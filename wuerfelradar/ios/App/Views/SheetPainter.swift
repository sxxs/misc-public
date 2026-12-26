import RadarTypes
import RadarVision
import SwiftUI

/// Draws on the field as if it were lying there: positions in cm, the result in points of the view
struct SheetPainter {
    let view: SheetView
    let mapping: PictureMapping
    let field: Field
    /// Middle of the field, and the way from there to its farthest corner
    let middle: Vec2, reach: Double

    init(field: Field, camera: CameraPose, mapping: PictureMapping) {
        view = SheetView(sheet: field.sheet, camera: camera)
        self.mapping = mapping
        self.field = field
        let m = Vec2(field.outline.reduce(0) { $0 + $1.x } / 4, field.outline.reduce(0) { $0 + $1.y } / 4)
        middle = m
        reach = field.outline.map { hypot($0.x - m.x, $0.y - m.y) }.max() ?? 1
    }

    /// On wood the sea of the paper would be lost
    var tint: Color { field.kind == .paper ? Theme.sea : Theme.glow }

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

    /// The field, larger by `grow` cm on every side
    func outline(grow: Double = 0) -> Path {
        let p = field.outline
        // Outward normals of the sides; the corners run from front left to the right
        let out = (0..<4).map { i -> Vec2 in
            let a = p[i], b = p[(i + 1) % 4], l = max(1e-6, hypot(b.x - a.x, b.y - a.y))
            return Vec2((b.y - a.y) / l, (a.x - b.x) / l)
        }
        return polygon((0..<4).map { i in
            let n = out[(i + 3) % 4], m = out[i], k = grow / max(0.3, 1 + n.x * m.x + n.y * m.y)
            return (p[i].x + k * (n.x + m.x), p[i].y + k * (n.y + m.y), 0)
        })
    }

    /// The part of a line across the frame that lies in the field
    private func inside(_ a: Vec2, _ b: Vec2) -> (Vec2, Vec2)? {
        var from = 0.0, to = 1.0
        for i in 0..<4 {
            let p = field.outline[i], q = field.outline[(i + 1) % 4], nx = p.y - q.y, ny = q.x - p.x // inward
            let start = (a.x - p.x) * nx + (a.y - p.y) * ny, end = (b.x - p.x) * nx + (b.y - p.y) * ny
            if start < 0, end < 0 { return nil }
            if start < 0 { from = max(from, start / (start - end)) } else if end < 0 { to = min(to, start / (start - end)) }
        }
        func at(_ t: Double) -> Vec2 { Vec2(a.x + t * (b.x - a.x), a.y + t * (b.y - a.y)) }
        return from < to ? (at(from), at(to)) : nil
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
        let w = view.sheet.size.width, d = view.sheet.size.depth
        let lines = stride(from: 5.0, to: w, by: 5).map { (Vec2($0, 0), Vec2($0, d)) } + stride(from: 5.0, to: d, by: 5).map { (Vec2(0, $0), Vec2(w, $0)) }
        for (a, b) in lines { if let (a, b) = inside(a, b) { path.addPath(line((a.x, a.y), (b.x, b.y))) } }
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
        for i in 0..<4 {
            let p = field.outline[i]
            func along(_ q: Vec2) -> (Double, Double, Double) {
                let k = length / max(length, hypot(q.x - p.x, q.y - p.y))
                return (p.x + k * (q.x - p.x), p.y + k * (q.y - p.y), 0)
            }
            path.addPath(polygon([along(field.outline[(i + 1) % 4]), (p.x, p.y, 0), along(field.outline[(i + 3) % 4])], closed: false))
        }
        return path
    }

    /// The dark room: everything except the field steps back. The marks stand on its corners and belong to it.
    func shade(_ pen: GraphicsContext, strength: Double) {
        let layers = 16, rim = field.kind == .paper ? 0.3 : 1.8
        for i in 0..<layers { // thin layers give a soft rim
            var path = Path(mapping.frame)
            path.addPath(outline(grow: rim + 0.16 * Double(i)))
            pen.fill(path, with: .color(Theme.room.opacity(1 - pow(1 - strength, 1 / Double(layers)))), style: FillStyle(eoFill: true))
        }
    }

    // MARK: Radar

    static let turn = 2.4 // s

    /// Direction of the beam, clockwise from the far edge
    static func beam(_ now: Double) -> Double { (now / turn).truncatingRemainder(dividingBy: 1) * 2 * .pi }

    /// Beam with afterglow and the rings of the scale, everything inside the field
    func radar(_ pen: GraphicsContext, now: Double, level: Double, still: Bool) {
        guard level > 0.01 else { return }
        let cx = middle.x, cy = middle.y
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
        let a = atan2(x - middle.x, y - middle.y)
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
