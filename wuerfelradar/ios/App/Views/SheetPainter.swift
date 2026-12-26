import RadarTypes
import RadarVision
import SwiftUI

/// Draws on the sheet as if it were lying there: positions in cm, the result in points of the view
struct SheetPainter {
    let view: SheetView
    let mapping: PictureMapping

    var size: SheetSize { view.sheet.size }

    func at(_ x: Double, _ y: Double, _ z: Double = 0) -> CGPoint? {
        guard let p = view.toImage(x, y, z) else { return nil }
        let q = mapping.toView(p)
        return q.x.isFinite && q.y.isFinite && abs(q.x) < 1e5 && abs(q.y) < 1e5 ? CGPoint(x: q.x, y: q.y) : nil
    }

    func polygon(_ points: [(Double, Double, Double)], closed: Bool = true) -> Path {
        var path = Path()
        for p in points {
            guard let q = at(p.0, p.1, p.2) else { return Path() }
            if path.isEmpty { path.move(to: q) } else { path.addLine(to: q) }
        }
        if closed { path.closeSubpath() }
        return path
    }

    /// The sheet, larger by `grow` cm on every side
    func outline(grow: Double = 0) -> Path {
        polygon([(-grow, -grow, 0), (size.width + grow, -grow, 0), (size.width + grow, size.depth + grow, 0), (-grow, size.depth + grow, 0)])
    }

    func ring(_ x: Double, _ y: Double, _ r: Double, z: Double = 0) -> Path {
        polygon((0..<56).map { i in
            let a = Double(i) * .pi / 28
            return (x + r * cos(a), y + r * sin(a), z)
        })
    }

    func line(_ a: (Double, Double), _ b: (Double, Double)) -> Path {
        polygon([(a.0, a.1, 0), (b.0, b.1, 0)], closed: false)
    }

    /// Points per cm there
    func scale(_ x: Double, _ y: Double) -> CGFloat {
        guard let p = at(x, y), let q = at(x + 1, y), let r = at(x, y + 1) else { return 10 }
        return max(hypot(q.x - p.x, q.y - p.y), hypot(r.x - p.x, r.y - p.y))
    }

    /// Lines every 5 cm
    func grid() -> Path {
        var path = Path()
        for x in stride(from: 5.0, to: size.width, by: 5) { path.addPath(line((x, 0), (x, size.depth))) }
        for y in stride(from: 5.0, to: size.depth, by: 5) { path.addPath(line((0, y), (size.width, y))) }
        return path
    }

    /// For rings that lie flat on the sheet: they pass behind the pieces standing there
    func flat(_ pen: GraphicsContext, behind pieces: [Piece]) -> GraphicsContext {
        var pen = pen
        let eye = view.cameraOnSheet
        for p in pieces {
            let far = max(0.01, hypot(p.x - eye.x, p.y - eye.y)), r = min(2, max(0.5, p.width / 2))
            let away = Vec2((p.x - eye.x) / far * r, (p.y - eye.y) / far * r), side = Vec2(away.y, -away.x), h = min(6, max(0, p.height))
            // A die is as wide above as below, a pawn is not
            let top = p.height > 1.5 * p.width ? 0.6 : 1
            pen.clip(to: polygon([(-1, 0.8, 0), (0, 1, 0), (0, top, h), (1, 0.8 * top, h), (1, -0.8 * top, h), (0, -top, h), (0, -1, 0), (-1, -0.8, 0)].map {
                (back: Double, across: Double, z: Double) in (p.x + back * away.x + across * side.x, p.y + back * away.y + across * side.y, z)
            }), options: .inverse)
        }
        return pen
    }

    /// Short strokes along the edges at the four corners
    func brackets(length: Double) -> Path {
        var path = Path()
        for (x, y, dx, dy) in [(0.0, 0.0, 1.0, 1.0), (size.width, 0, -1, 1), (size.width, size.depth, -1, -1), (0, size.depth, 1, -1)] {
            path.addPath(polygon([(x + dx * length, y, 0), (x, y, 0), (x, y + dy * length, 0)], closed: false))
        }
        return path
    }

    /// The dark room: everything except the sheet steps back
    func shade(_ pen: GraphicsContext, strength: Double) {
        let layers = 16
        for i in 0..<layers { // thin layers give a soft rim
            var path = Path(mapping.frame)
            path.addPath(outline(grow: 0.3 + 0.16 * Double(i)))
            pen.fill(path, with: .color(Theme.room.opacity(1 - pow(1 - strength, 1 / Double(layers)))), style: FillStyle(eoFill: true))
        }
    }

    // MARK: Radar

    static let turn = 2.4 // s

    /// Direction of the beam, clockwise from the far edge
    static func beam(_ now: Double) -> Double { (now / turn).truncatingRemainder(dividingBy: 1) * 2 * .pi }

    /// Beam with afterglow and the rings of the scale, everything inside the sheet
    func radar(_ pen: GraphicsContext, now: Double, level: Double, still: Bool, tint: Color = Theme.sea) {
        guard level > 0.01 else { return }
        let cx = size.width / 2, cy = size.depth / 2, reach = hypot(cx, cy)
        var pen = pen
        pen.clip(to: outline())
        pen.opacity = level * (still ? 0.6 + 0.4 * sin(now * 2.4) : 1)
        for r in stride(from: 5.0, to: reach, by: 5) {
            pen.stroke(ring(cx, cy, r), with: .color(tint.opacity(0.34)), lineWidth: 1)
        }
        guard !still else { return }
        let lead = Self.beam(now), slices = 46, tail = 2.5
        func rim(_ a: Double) -> (Double, Double, Double) { (cx + reach * sin(a), cy + reach * cos(a), 0) }
        for i in 0..<slices {
            let k = Double(i) / Double(slices), a = lead - k * tail
            // no smoothing: it would show the seams between the slices
            pen.fill(polygon([(cx, cy, 0), rim(a), rim(a - tail / Double(slices))]),
                     with: .color(tint.opacity(0.5 * pow(1 - k, 2.2))), style: FillStyle(antialiased: false))
        }
        let end = rim(lead)
        pen.stroke(line((cx, cy), (end.0, end.1)), with: .color(tint.opacity(0.9)), lineWidth: 2)
    }

    /// How brightly something at (x, y) still glows after the beam has passed, 1 to 0
    func echo(_ x: Double, _ y: Double, _ now: Double) -> Double {
        let a = atan2(x - size.width / 2, y - size.depth / 2)
        let lag = (Self.beam(now) - a).truncatingRemainder(dividingBy: 2 * .pi)
        return exp(-1.1 * (lag < 0 ? lag + 2 * .pi : lag))
    }

    /// A coloured ring that can be told from white paper, yellow included
    func mark(_ pen: GraphicsContext, _ x: Double, _ y: Double, radius: Double, color: Color, width: Double, opacity: Double) {
        guard opacity > 0.01, radius > 0 else { return }
        let path = ring(x, y, radius), w = max(1.5, scale(x, y) * width)
        pen.stroke(path, with: .color(Theme.ink.opacity(0.45 * opacity)), lineWidth: w + 2.5)
        pen.stroke(path, with: .color(color.opacity(opacity)), lineWidth: w)
    }

    /// Light standing on the sheet, seen from the side as well as from above
    func beacon(_ pen: GraphicsContext, _ x: Double, _ y: Double, height: Double, color: Color, opacity: Double) {
        guard opacity > 0.01, let foot = at(x, y), let top = at(x, y, height) else { return }
        let w = scale(x, y) * 1.1
        var path = Path()
        path.move(to: CGPoint(x: foot.x - w, y: foot.y))
        path.addLine(to: CGPoint(x: top.x - w * 1.5, y: top.y))
        path.addLine(to: CGPoint(x: top.x + w * 1.5, y: top.y))
        path.addLine(to: CGPoint(x: foot.x + w, y: foot.y))
        path.closeSubpath()
        pen.fill(path, with: .linearGradient(Gradient(colors: [color.opacity(0.75 * opacity), color.opacity(0)]), startPoint: foot, endPoint: top))
    }
}

/// Goes a little beyond 1 and comes back
func spring(_ t: Double) -> Double {
    t <= 0 ? 0 : 1 - exp(-7 * t) * cos(11 * t)
}
