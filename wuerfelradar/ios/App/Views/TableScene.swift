import QuartzCore
import RadarTypes
import RadarVision
import SwiftUI

/// The table as the phone sees it: the sheet and dice. Drawn with the same projection as in the game.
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

    var body: some View {
        TimelineView(.animation(paused: still || !beam)) { _ in
            Canvas { pen, size in
                let now = still ? 0.55 : CACurrentMediaTime(), painter = Self.painter(size)
                let glow = Gradient(colors: [Theme.sea.opacity(0.5), Theme.sea.opacity(0)])
                let middle = painter.at(14.85, 10.5) ?? .zero
                pen.fill(Path(CGRect(origin: .zero, size: size)), with: .radialGradient(glow, center: middle, startRadius: 0, endRadius: min(size.width * 0.75, size.height * 0.47)))
                var shadow = pen
                shadow.addFilter(.shadow(color: .black.opacity(0.6), radius: 18, y: 10))
                shadow.fill(painter.outline(), with: .color(Theme.paper))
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
                    pen.stroke(painter.ring(p.x, p.y, 3), with: .color(Theme.ink.opacity(0.75)), style: StrokeStyle(lineWidth: 2, dash: [6, 5]))
                }
                for d in dice.sorted(by: { $0.y > $1.y }) { die(pen, painter, d.color.paint, d.x, d.y, d.turn) }
            }
        }
        .accessibilityHidden(true)
    }

    private static func painter(_ size: CGSize) -> SheetPainter {
        let w = max(1, size.width), h = max(1, size.height)
        // 26 cm in front of the sheet, 22 cm above it, looking down; world: x right, y up, -z away from the player
        let down = atan2(22.0, 26 + 9.5), focal = min(w * 1.02, h * 1.75)
        let camera = CameraPose(width: Int(w), height: Int(h), fx: focal, fy: focal, cx: w / 2, cy: h / 2, transform: [
            1, 0, 0, 0,
            0, cos(down), -sin(down), 0,
            0, sin(down), cos(down), 0,
            0.1485, 0.22, 0.26, 1,
        ])
        let sheet = Sheet(size: .landscape, origin: Vec3(0, 0, 0), right: Vec3(1, 0, 0), back: Vec3(0, 0, -1), up: Vec3(0, 1, 0))
        return SheetPainter(view: SheetView(sheet: sheet, camera: camera),
                            mapping: PictureMapping(imageWidth: w, imageHeight: h, viewWidth: w, viewHeight: h, quarterTurns: 0))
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
