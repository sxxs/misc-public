import QuartzCore
import RadarGame
import RadarTypes
import RadarVision
import SwiftUI

extension PictureMapping {
    /// Where the picture lies in the view
    var frame: CGRect {
        let a = toView(Vec2(-0.5, -0.5)), b = toView(Vec2(imageWidth - 0.5, imageHeight - 0.5))
        return CGRect(x: min(a.x, b.x), y: min(a.y, b.y), width: abs(a.x - b.x), height: abs(a.y - b.y))
    }
}

/// Everything that is drawn on the field while playing
struct SheetOverlay: View {
    let model: AppModel
    let mapping: PictureMapping
    @Environment(\.calm) private var still

    var body: some View {
        TimelineView(.animation(paused: !model.animating)) { _ in
            // Read here as well, because nobody watches what the canvas reads while it draws
            let _ = (model.now.round, model.marks?.begun, model.playing?.finale, model.sweep, model.settings, model.showsDiagnosis)
            Canvas { pen, _ in
                guard let field = model.now.field, let camera = model.now.camera else { return }
                let painter = SheetPainter(field: field, camera: camera, mapping: mapping), clock = CACurrentMediaTime()
                pen.clip(to: Path(mapping.frame))
                painter.shade(pen, strength: 0.62)
                let flat = painter.flat(pen, behind: model.now.live?.pieces ?? [])
                radar(pen, rings: flat, painter, clock)
                if let marks = model.marks { show(marks, flat, painter, clock - marks.begun) }
                if let playing = model.playing, let heard = model.sound.elapsed { show(playing, flat, above: pen, painter, heard) }
                if model.showsDiagnosis { diagnosis(pen, painter) }
            }
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }

    private func radar(_ pen: GraphicsContext, rings: GraphicsContext, _ painter: SheetPainter, _ clock: Double) {
        let level = model.sweep.level(clock)
        guard level > 0.01, model.preferences.showsSweep else { return }
        painter.radar(pen, now: clock, level: level, still: still)
        // What the app sees right now answers the beam. These are the pieces lying there, never the places wanted.
        for p in model.now.live?.pieces ?? [] {
            let echo = still ? 0.6 : painter.echo(p.x, p.y, clock)
            painter.mark(rings, p.x, p.y, radius: 1.5 + (still ? 0 : 0.7 * (1 - echo)), color: p.color?.paint ?? painter.tint, width: 0.16, opacity: level * echo)
        }
    }

    private func show(_ marks: AppModel.Marks, _ pen: GraphicsContext, _ painter: SheetPainter, _ t: Double) {
        let away = min(1, max(0, (AppModel.marksTime - t) / 0.45))
        for (i, p) in marks.places.enumerated() {
            let age = t - Double(i) * 0.13
            guard age > 0 else { continue }
            let grown = still ? 1 : spring(age)
            pen.fill(painter.ring(p.x, p.y, 1.9 * grown), with: .color(p.color.paint.opacity(0.3 * away)))
            painter.mark(pen, p.x, p.y, radius: 1.9 * grown, color: p.color.paint, width: 0.34, opacity: away)
            guard !still, age < 0.7 else { continue }
            let k = age / 0.7
            painter.mark(pen, p.x, p.y, radius: 1.9 + 2.6 * (1 - pow(1 - k, 3)), color: p.color.paint, width: 0.16, opacity: (1 - k) * away)
        }
    }

    private func show(_ playing: AppModel.Playing, _ pen: GraphicsContext, above: GraphicsContext, _ painter: SheetPainter, _ t: Double) {
        let end = playing.finale ?? playing.score.total
        for sound in playing.score.sounds {
            guard let i = sound.piece, playing.items.indices.contains(i) else { continue }
            let item = playing.items[i], age = t - sound.at, paint = item.color.paint
            guard age >= 0 else { continue }
            switch sound.kind {
            case .hit:
                let fade = min(1, max(0, (end + 0.7 - t) / 0.7)), grown = still ? 1 : spring(age * 1.4)
                let sounding = age < sound.duration ? 1.0 : max(0, 1 - (age - sound.duration) / 0.4)
                painter.beacon(pen, item.x, item.y, height: 7 * grown, color: paint, opacity: sounding * fade)
                pen.fill(painter.ring(item.x, item.y, 2.2 * grown), with: .color(paint.opacity(0.3 * fade)))
                painter.mark(pen, item.x, item.y, radius: 2.2 * grown, color: paint, width: 0.5, opacity: fade)
            case .beep:
                if still {
                    if age < sound.duration + 0.1 { painter.mark(pen, item.x, item.y, radius: 2.2, color: paint, width: 0.4, opacity: 1) }
                } else if age < 0.6 {
                    let k = age / 0.6
                    painter.mark(pen, item.x, item.y, radius: 1 + 3.8 * (1 - pow(1 - k, 2.4)), color: paint, width: 0.42 * (1 - k) + 0.08, opacity: pow(1 - k, 1.2))
                }
            case .trend:
                // Not another ring for a beep: this note says whether the piece has come nearer, so its ring closes in or goes away
                guard age < 0.7, let trend = item.trend, trend != .same else { continue }
                let k = age / 0.7, far = trend == .warmer ? 1 - k : k
                painter.mark(pen, item.x, item.y, radius: still ? 2.2 : 1.6 + 2.6 * far, color: paint, width: 0.3, opacity: still ? 1 : 1 - k * k)
            case .buzz:
                guard age < sound.duration + 0.25 else { continue }
                let k = age / (sound.duration + 0.25), shiver = still ? 0 : 0.35 * (1 - k) * sin(age * 95)
                let path = painter.ring(item.x + shiver, item.y, 2.1), w = painter.scale(item.x, item.y) * 0.4
                pen.stroke(path, with: .color(Theme.ink.opacity(0.85 * (1 - k * k))), style: StrokeStyle(lineWidth: w, dash: [w * 1.6, w * 1.3]))
            }
        }
        if let finale = playing.finale, t >= finale { celebrate(playing, pen, above: above, painter, t - finale) }
    }

    /// All colours of the pattern run over the sheet and small dice jump up. Less than two seconds.
    private func celebrate(_ playing: AppModel.Playing, _ pen: GraphicsContext, above: GraphicsContext, _ painter: SheetPainter, _ t: Double) {
        let colors = PieceColor.allCases.filter { c in playing.items.contains { $0.color == c } }
        let fade = min(1, max(0, (1.9 - t) / 0.5))
        guard !still else {
            for (i, c) in colors.enumerated() {
                pen.stroke(painter.outline(grow: Double(i) * 0.7), with: .color(c.paint.opacity(fade)), lineWidth: 4)
            }
            return
        }
        var sheet = pen
        sheet.clip(to: painter.outline())
        for (i, c) in (colors + colors).enumerated() {
            let k = (t - Double(i) * 0.15) / 0.95
            guard k > 0, k < 1 else { continue }
            painter.mark(sheet, painter.middle.x, painter.middle.y, radius: 20 * (1 - pow(1 - k, 2)), color: c.paint, width: 1.1 * (1 - k) + 0.2, opacity: 1 - k)
        }
        for i in 0..<64 {
            func dice(_ n: Int) -> Double { let x = sin(Double(i * 7 + n) * 12.9898) * 43758.5453; return x - x.rounded(.down) }
            let from = playing.items[i % playing.items.count], age = t - 0.25 * dice(1)
            guard age > 0 else { continue }
            let x = from.x + (dice(2) - 0.5) * 22 * age, y = from.y + (dice(3) - 0.5) * 16 * age
            let z = 1 + (17 + 17 * dice(4)) * age - 21 * age * age
            guard z > 0, let p = painter.at(x, y, z) else { continue }
            let s = painter.scale(x, y) * (0.32 + 0.3 * dice(5)), spin = Angle.radians((dice(6) - 0.5) * 16 * age + dice(6) * 6)
            var one = above
            one.translateBy(x: p.x, y: p.y)
            one.rotate(by: spin)
            one.opacity = fade
            let square = CGRect(x: -s, y: -s, width: 2 * s, height: 2 * s)
            one.fill(Path(roundedRect: square, cornerRadius: s * 0.35), with: .color(colors[i % colors.count].paint))
            one.fill(Path(ellipseIn: square.insetBy(dx: s * 0.68, dy: s * 0.68)), with: .color(Theme.paper))
        }
    }

    // MARK: Diagnosis

    private func diagnosis(_ pen: GraphicsContext, _ painter: SheetPainter) {
        pen.stroke(painter.grid(), with: .color(painter.tint.opacity(0.55)), lineWidth: 0.7)
        pen.stroke(painter.outline(), with: .color(Theme.glow), lineWidth: 1.5)
        for p in model.now.pattern ?? [] {
            guard let paint = p.color?.paint else { continue }
            pen.stroke(painter.ring(p.x, p.y, model.settings.tolerance), with: .color(paint), style: StrokeStyle(lineWidth: 1.8, dash: [6, 4]))
        }
        guard let live = model.now.live else { return }
        var taken: [CGRect] = [], labels: [(GraphicsContext.ResolvedText, CGRect, Color)] = []
        for (p, odd) in live.pieces.map({ ($0, false) }) + live.odd.map({ ($0, true) }) {
            let paint = odd ? Theme.amber : p.color?.paint ?? Theme.paper
            if p.box.count == 4 {
                let a = mapping.toView(Vec2(p.box[0], p.box[1])), b = mapping.toView(Vec2(p.box[2], p.box[3]))
                pen.stroke(Path(CGRect(x: min(a.x, b.x), y: min(a.y, b.y), width: abs(a.x - b.x), height: abs(a.y - b.y))), with: .color(paint), lineWidth: 1.5)
            }
            guard let foot = painter.at(p.x, p.y) else { continue }
            let dot = Path(ellipseIn: CGRect(x: foot.x - 4, y: foot.y - 4, width: 8, height: 8))
            pen.fill(dot, with: .color(paint))
            pen.stroke(dot, with: .color(Theme.ink), lineWidth: 1.5)
            var words = odd ? "kein Teil" : p.color.map { ColorInfo.of($0).name } ?? "Farbe?"
            if let item = model.now.verdict?.items.first(where: { $0.color == p.color && hypot($0.x - p.x, $0.y - p.y) < 1 }) {
                words = item.distance.map { "\(german($0)) cm\(item.hit ? " Treffer" : "")" } ?? "zu viel"
            }
            if p.covered { words += ", verdeckt" }
            let text = pen.resolve(Text(words).font(.caption2.weight(.semibold)).foregroundStyle(Theme.paper))
            let size = text.measure(in: CGSize(width: 200, height: 40))
            var label = CGRect(origin: CGPoint(x: min(foot.x + 8, mapping.frame.maxX - size.width - 6), y: foot.y + 6), size: size)
            while let other = taken.first(where: { $0.intersects(label.insetBy(dx: -5, dy: -2)) }) { label.origin.y = other.maxY + 4 }
            taken.append(label)
            labels.append((text, label, paint))
        }
        for (text, label, paint) in labels {
            let plate = Path(roundedRect: label.insetBy(dx: -4, dy: -1), cornerRadius: 3)
            pen.fill(plate, with: .color(Theme.ink.opacity(0.8)))
            pen.stroke(plate, with: .color(paint), lineWidth: 1)
            pen.draw(text, in: label)
        }
    }
}
