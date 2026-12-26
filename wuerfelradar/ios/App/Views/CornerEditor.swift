import RadarTypes
import RadarVision
import SwiftUI

/// The four corners: proposal of the app or points set by hand, with a grid that shows whether they are right.
/// Marks get a ring round their foot in the colour the app has seen.
struct CornerEditor: View {
    let model: AppModel
    let mapping: PictureMapping
    @Environment(\.calm) private var still

    private var desk: CornerDesk { model.corners }

    /// Radius of the area that takes hold of a handle, points
    private static let reach = 34.0

    var body: some View {
        let camera = desk.still?.frame.camera ?? model.now.camera
        let painter = desk.field.flatMap { field in camera.map { SheetPainter(field: field, camera: $0, mapping: mapping) } }
        let handles = desk.still != nil ? desk.points.map { Optional($0) } : painter.flatMap { p in camera.map { CornerDesk.corners(p.field, $0) } } ?? []
        let places = handles.compactMap { $0.map { p in let q = mapping.toView(p); return CGPoint(x: q.x, y: q.y) } }
        ZStack {
            if let picture = desk.still?.picture {
                StillPicture(picture: picture, mapping: mapping)
            }
            Canvas { pen, _ in
                pen.clip(to: Path(mapping.frame))
                if let painter {
                    painter.shade(pen, strength: 0.35)
                    pen.fill(painter.outline(), with: .color(painter.tint.opacity(0.10)))
                    pen.stroke(painter.grid(), with: .color(painter.tint.opacity(painter.field.kind == .paper ? 0.7 : 0.5)), lineWidth: 1)
                    pen.stroke(painter.outline(), with: .color(painter.tint), lineWidth: 1.5)
                    if painter.field.kind == .paper {
                        let brackets = painter.brackets(length: 3.2)
                        pen.stroke(brackets, with: .color(Theme.ink.opacity(0.6)), style: StrokeStyle(lineWidth: 8, lineCap: .round, lineJoin: .round))
                        pen.stroke(brackets, with: .color(Theme.glow), style: StrokeStyle(lineWidth: 4.5, lineCap: .round, lineJoin: .round))
                    }
                    // By hand the handles are enough
                    for m in painter.field.marks where desk.still == nil {
                        // On a small picture a thick line would fill the ring and hide the foot
                        let ring = painter.ring(m.at.x, m.at.y, 1.5), width = min(4, 0.28 * painter.scale(m.at.x, m.at.y))
                        pen.stroke(ring, with: .color(Theme.ink.opacity(0.6)), lineWidth: 1.75 * width)
                        pen.stroke(ring, with: .color(m.color?.paint ?? Theme.paper), lineWidth: width)
                    }
                    label("vorn", pen, painter)
                } else if places.count > 1 {
                    var path = Path()
                    path.addLines(places)
                    pen.stroke(path, with: .color(Theme.glow.opacity(0.7)), style: StrokeStyle(lineWidth: 1.5, dash: [5, 5]))
                }
                // The rings of the marks are enough until somebody takes hold of one
                for (i, p) in places.enumerated() where desk.still != nil || painter?.field.kind == .paper {
                    let r = desk.dragging == i ? 16.0 : 11
                    let circle = Path(ellipseIn: CGRect(x: p.x - r, y: p.y - r, width: 2 * r, height: 2 * r))
                    pen.stroke(circle, with: .color(Theme.ink.opacity(0.6)), lineWidth: 5)
                    pen.stroke(circle, with: .color(Theme.paper), lineWidth: 2.5)
                }
            }
            if desk.still == nil, desk.field == nil, model.trouble == nil { Searching(still: still) }
        }
        .overlay {
            if let i = desk.dragging, let desk = desk.still, model.corners.points.indices.contains(i) {
                Magnifier(picture: desk.picture, point: model.corners.points[i], mapping: mapping)
            }
        }
        .contentShape(Rectangle())
        .gesture(DragGesture(minimumDistance: 0).onChanged { drag in
            let p = mapping.toImage(Vec2(drag.location.x, drag.location.y))
            if desk.dragging == nil {
                // Only the beginning of a touch may take hold of a handle
                guard hypot(drag.translation.width, drag.translation.height) < 8 else { return }
                model.touchCorner(p, reach: Self.reach / mapping.scale)
            } else {
                desk.drag(p)
            }
        }.onEnded { _ in desk.release() })
        .accessibilityElement()
        .accessibilityLabel("Kamerabild, \(desk.kind == .table ? "Hütchen" : "Blatt") \(desk.field == nil ? "noch nicht gefunden" : "gefunden")")
    }

    /// Inside, in the middle of the front edge
    private func label(_ text: String, _ pen: GraphicsContext, _ painter: SheetPainter) {
        let a = painter.field.outline[0], b = painter.field.outline[1], x = (a.x + b.x) / 2, y = (a.y + b.y) / 2
        guard let p = painter.at(x, y + 1.6), let edge = painter.at(x, y), let line = painter.at(x, y + 5) else { return }
        // Light on dark, whatever lies below: paper, light or dark wood
        let onPaper = painter.field.kind == .paper, words = pen.resolve(Text(text).font(.footnote.weight(.semibold)).foregroundStyle(onPaper ? Theme.sea : Theme.paper))
        // Where the first row of the grid is too flat for a word, it stands outside the field. The front edge may be the far one.
        let out = CGPoint(x: edge.x - line.x, y: edge.y - line.y), length = max(1, hypot(out.x, out.y)), fits = abs(out.y) > 26 || abs(out.x) > 44
        var at = fits ? p : CGPoint(x: edge.x + out.x / length * 24, y: edge.y + out.y / length * 14)
        let s = words.measure(in: CGSize(width: 200, height: 40)), room = pen.clipBoundingRect.insetBy(dx: s.width / 2 + 9, dy: s.height / 2 + 4)
        if room.width > 0, room.height > 0 { at = CGPoint(x: min(room.maxX, max(room.minX, at.x)), y: min(room.maxY, max(room.minY, at.y))) }
        if onPaper, fits { return pen.draw(words, at: at) }
        pen.fill(Path(roundedRect: CGRect(x: at.x - s.width / 2 - 7, y: at.y - s.height / 2 - 2, width: s.width + 14, height: s.height + 4), cornerRadius: 5), with: .color(Theme.ink.opacity(0.75)))
        pen.draw(onPaper ? pen.resolve(Text(text).font(.footnote.weight(.semibold)).foregroundStyle(Theme.paper)) : words, at: at)
    }
}

/// The frozen picture, exactly where the live picture was
private struct StillPicture: View {
    let picture: UIImage
    let mapping: PictureMapping

    var body: some View {
        Canvas { pen, _ in
            let frame = mapping.frame
            pen.translateBy(x: frame.midX, y: frame.midY)
            pen.rotate(by: .degrees(90 * Double(mapping.quarterTurns)))
            let w = mapping.imageWidth * mapping.scale, h = mapping.imageHeight * mapping.scale
            pen.draw(Image(uiImage: picture), in: CGRect(x: -w / 2, y: -h / 2, width: w, height: h))
        }
        .accessibilityHidden(true)
    }
}

/// Shows what the finger hides, in the corner away from it
private struct Magnifier: View {
    let picture: UIImage
    let point: Vec2
    let mapping: PictureMapping
    private static let zoom = 2.6

    var body: some View {
        GeometryReader { space in
            let finger = mapping.toView(point), glassSize = min(136, space.size.width * 0.45), half = glassSize / 2 + 10
            let x = finger.x < space.size.width / 2 ? space.size.width - half : half
            let y = finger.y < space.size.height / 2 && finger.y < 2 * half + 40 ? space.size.height - half : half
            Canvas { pen, size in
                let circle = Path(ellipseIn: CGRect(origin: .zero, size: size).insetBy(dx: 2, dy: 2))
                var glass = pen
                glass.clip(to: circle)
                glass.fill(circle, with: .color(Theme.room))
                glass.translateBy(x: size.width / 2, y: size.height / 2)
                glass.rotate(by: .degrees(90 * Double(mapping.quarterTurns)))
                glass.scaleBy(x: Self.zoom, y: Self.zoom)
                glass.draw(Image(uiImage: picture).interpolation(.medium),
                           in: CGRect(x: -point.x - 0.5, y: -point.y - 0.5, width: mapping.imageWidth, height: mapping.imageHeight))
                var cross = Path()
                cross.move(to: CGPoint(x: size.width / 2, y: 0)); cross.addLine(to: CGPoint(x: size.width / 2, y: size.height))
                cross.move(to: CGPoint(x: 0, y: size.height / 2)); cross.addLine(to: CGPoint(x: size.width, y: size.height / 2))
                var lines = pen
                lines.clip(to: circle)
                lines.stroke(cross, with: .color(Theme.sea), lineWidth: 1)
                pen.stroke(circle, with: .color(Theme.paper), lineWidth: 3)
            }
            .frame(width: glassSize, height: glassSize)
            .position(x: x, y: y)
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}

/// A beam over the whole picture while the app is looking for the field
private struct Searching: View {
    let still: Bool

    var body: some View {
        TimelineView(.animation(paused: still)) { time in
            Canvas { pen, size in
                let centre = CGPoint(x: size.width / 2, y: size.height * 0.58), reach = hypot(size.width, size.height)
                let turn = still ? 0.12 : (time.date.timeIntervalSinceReferenceDate / 3.2).truncatingRemainder(dividingBy: 1)
                let beam = Gradient(stops: [.init(color: Theme.glow.opacity(0), location: 0), .init(color: Theme.glow.opacity(0), location: 0.68),
                                            .init(color: Theme.glow.opacity(0.3), location: 1)])
                var sweep = pen
                sweep.translateBy(x: centre.x, y: centre.y)
                sweep.rotate(by: .degrees(360 * turn))
                sweep.fill(Path(ellipseIn: CGRect(x: -reach, y: -reach, width: 2 * reach, height: 2 * reach)), with: .conicGradient(beam, center: .zero))
                for r in stride(from: 60.0, to: reach, by: 70) {
                    pen.stroke(Path(ellipseIn: CGRect(x: centre.x - r, y: centre.y - r, width: 2 * r, height: 2 * r)), with: .color(Theme.glow.opacity(0.22)), lineWidth: 1)
                }
            }
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}
