import QuartzCore
import RadarTypes
import RadarVision
import SwiftUI

/// The table as the phone sees it: dice in the field between four pawns. Drawn with the same projection as in the game.
struct TableScene: View {
    struct Die { var color: PieceColor; var x, y, turn: Double }
    struct Place { var color: PieceColor; var x, y: Double }

    var dice = [Die(color: .blau, x: 21.5, y: 15, turn: 0.5), Die(color: .gelb, x: 9.5, y: 14, turn: 0.2),
                Die(color: .gruen, x: 23, y: 6, turn: 1.1), Die(color: .rot, x: 7, y: 5.5, turn: 0.8)]
    /// Rings as the game draws them round what it has understood
    var rings: [Place] = []
    /// Places somebody has to remember, dashed
    var wanted: [Place] = []
    var beam = true
    @Environment(\.calm) private var still

    private static let corners = [Die(color: .rot, x: 0, y: 0, turn: 0), Die(color: .gruen, x: 29.7, y: 0, turn: 0),
                                  Die(color: .blau, x: 29.7, y: 21, turn: 0), Die(color: .gelb, x: 0, y: 21, turn: 0)]

    var body: some View {
        TimelineView(.animation(paused: still || !beam)) { _ in
            Canvas { pen, size in
                let now = still ? 0.55 : CACurrentMediaTime(), painter = Self.painter(size)
                // A lamp over the table. Its light ends before the picture does.
                if let middle = painter.at(14.85, 9.5) {
                    let wide = size.width / 2, flat = min(0.62, 0.98 * min(middle.y, size.height - middle.y) / wide)
                    let light = Gradient(stops: [.init(color: Theme.wood, location: 0), .init(color: Theme.wood.opacity(0.92), location: 0.6),
                                                 .init(color: Theme.wood.opacity(0.45), location: 0.84), .init(color: Theme.wood.opacity(0), location: 1)])
                    var table = pen
                    table.translateBy(x: middle.x, y: middle.y)
                    table.scaleBy(x: 1, y: flat)
                    table.fill(Path(ellipseIn: CGRect(x: -wide, y: -wide, width: 2 * wide, height: 2 * wide)), with: .radialGradient(light, center: .zero, startRadius: 0, endRadius: wide))
                }
                pen.stroke(painter.outline(), with: .color(Theme.paper.opacity(0.8)), style: StrokeStyle(lineWidth: 1.5, dash: [7, 6]))
                if beam {
                    painter.radar(pen, now: now, level: 1, still: false)
                    for d in dice {
                        let echo = painter.echo(d.x, d.y, now)
                        painter.mark(pen, d.x, d.y, radius: 1.9 + 1.6 * (1 - echo), color: d.color.paint, width: 0.3, opacity: echo * echo)
                    }
                }
                for p in rings {
                    pen.fill(painter.ring(p.x, p.y, 2.7), with: .color(p.color.paint.opacity(0.3)))
                    painter.mark(pen, p.x, p.y, radius: 2.7, color: p.color.paint, width: 0.34, opacity: 1)
                }
                for p in wanted {
                    pen.stroke(painter.ring(p.x, p.y, 3), with: .color(Theme.paper), style: StrokeStyle(lineWidth: 2, dash: [6, 5]))
                }
                for d in Self.corners where d.y > 10 { pawn(pen, painter, d.color.paint, d.x, d.y) }
                for d in dice.sorted(by: { $0.y > $1.y }) { die(pen, painter, d.color.paint, d.x, d.y, d.turn) }
                for d in Self.corners where d.y < 10 { pawn(pen, painter, d.color.paint, d.x, d.y) }
            }
        }
        .accessibilityHidden(true)
    }

    private static func painter(_ size: CGSize) -> SheetPainter {
        let w = max(1, size.width), h = max(1, size.height)
        // 26 cm in front of the sheet, 22 cm above it, looking down; world: x right, y up, -z away from the player
        let down = atan2(22.0, 26 + 9.5), focal = min(w * 0.92, h * 1.6)
        let camera = CameraPose(width: Int(w), height: Int(h), fx: focal, fy: focal, cx: w / 2, cy: h / 2, transform: [
            1, 0, 0, 0,
            0, cos(down), -sin(down), 0,
            0, sin(down), cos(down), 0,
            0.1485, 0.22, 0.26, 1,
        ])
        let sheet = Sheet(size: .landscape, origin: Vec3(0, 0, 0), right: Vec3(1, 0, 0), back: Vec3(0, 0, -1), up: Vec3(0, 1, 0))
        let field = Field(kind: .table, sheet: sheet, outline: corners.map { Vec2($0.x, $0.y) })
        return SheetPainter(field: field, camera: camera,
                            mapping: PictureMapping(imageWidth: w, imageHeight: h, viewWidth: w, viewHeight: h, quarterTurns: 0))
    }

    private func pawn(_ pen: GraphicsContext, _ painter: SheetPainter, _ paint: Color, _ x: Double, _ y: Double) {
        guard let foot = painter.at(x, y), let neck = painter.at(x, y, 3.1), let head = painter.at(x, y, 3.8) else { return }
        let k = painter.scale(x, y), base = painter.ring(x, y, 1.35)
        var shadow = pen
        shadow.addFilter(.blur(radius: 4))
        shadow.fill(base.offsetBy(dx: 4, dy: 3), with: .color(Theme.ink.opacity(0.45)))
        // The same light as on the dice: the right side lies in the shade
        let light = GraphicsContext.Shading.linearGradient(Gradient(colors: [paint, paint, Theme.ink]), startPoint: CGPoint(x: foot.x - 1.35 * k, y: 0), endPoint: CGPoint(x: foot.x + 4.2 * k, y: 0))
        pen.fill(base, with: light)
        pen.fill(Path { p in
            p.move(to: CGPoint(x: foot.x - 1.35 * k, y: foot.y))
            p.addQuadCurve(to: CGPoint(x: neck.x - 0.42 * k, y: neck.y), control: CGPoint(x: foot.x - 0.55 * k, y: (foot.y + neck.y) / 2))
            p.addLine(to: CGPoint(x: neck.x + 0.42 * k, y: neck.y))
            p.addQuadCurve(to: CGPoint(x: foot.x + 1.35 * k, y: foot.y), control: CGPoint(x: foot.x + 0.55 * k, y: (foot.y + neck.y) / 2))
            p.closeSubpath()
        }, with: light)
        pen.fill(Path(ellipseIn: CGRect(x: head.x - 0.95 * k, y: head.y - 0.95 * k, width: 1.9 * k, height: 1.9 * k)), with: light)
    }

    private func die(_ pen: GraphicsContext, _ painter: SheetPainter, _ paint: Color, _ x: Double, _ y: Double, _ turn: Double) {
        let s = 2.6, c = cos(turn), n = sin(turn)
        func at(_ u: Double, _ v: Double, _ z: Double) -> (Double, Double, Double) { (x + (u * c - v * n) * s / 2, y + (u * n + v * c) * s / 2, z * s) }
        let floor = painter.polygon([at(-1.1, -1.1, 0), at(1.1, -1.1, 0), at(1.1, 1.1, 0), at(-1.1, 1.1, 0)])
        var shadow = pen
        shadow.addFilter(.blur(radius: 4))
        shadow.fill(floor.offsetBy(dx: 4, dy: 3), with: .color(Theme.ink.opacity(0.45)))
        // sides whose outside faces the camera
        let eye = painter.view.cameraOnSheet
        for (u, v) in [(0.0, -1.0), (1, 0), (0, 1), (-1, 0)] {
            let nx = u * c - v * n, ny = u * n + v * c
            guard nx * (eye.x - x) + ny * (eye.y - y) > s / 2 else { continue }
            let side = painter.polygon([at(u - v, v + u, 0), at(u + v, v - u, 0), at(u + v, v - u, 1), at(u - v, v + u, 1)])
            pen.fill(side, with: .color(paint))
            pen.fill(side, with: .color(Theme.ink.opacity(0.28 + 0.16 * nx)))
        }
        pen.fill(painter.polygon([at(-1, -1, 1), at(1, -1, 1), at(1, 1, 1), at(-1, 1, 1)]), with: .color(paint))
        for (u, v) in [(0.0, 0.0), (-0.52, -0.52), (0.52, 0.52)] {
            pen.fill(painter.polygon((0..<20).map { i in at(u + 0.17 * cos(Double(i) * .pi / 10), v + 0.17 * sin(Double(i) * .pi / 10), 1) }), with: .color(Theme.paper))
        }
    }
}
