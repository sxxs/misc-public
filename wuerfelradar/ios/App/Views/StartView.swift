import QuartzCore
import RadarTypes
import RadarVision
import SwiftUI

/// One screen: what the game is, what it needs, one button
struct StartView: View {
    let model: AppModel
    @ScaledMetric(relativeTo: .largeTitle) private var large = 58.0

    var body: some View {
        GeometryReader { space in
            if space.size.width > space.size.height {
                HStack(spacing: 24) {
                    TableScene().frame(width: space.size.width * 0.46)
                    page(low: true)
                }
            } else {
                VStack(spacing: 0) {
                    TableScene().frame(height: space.size.height * (space.size.height < 700 ? 0.27 : 0.36))
                    page(low: false)
                }
            }
        }
    }

    /// `low`: on its side the phone has little height
    private func page(low: Bool) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            ScrollView {
                VStack(alignment: .leading, spacing: low ? 10 : 14) {
                    Text("Würfelradar")
                        .font(Theme.title(low ? large * 0.8 : large))
                        .lineLimit(1)
                        .minimumScaleFactor(0.5)
                        .accessibilityAddTraits(.isHeader)
                    Text("Leg ein Muster, jemand baut es nach. Je schneller es piept, desto näher liegt das Teil.")
                        .font(low ? .body : .title3)
                    VStack(alignment: .leading, spacing: low ? 6 : 9) {
                        need("Ein leeres weißes A4-Blatt") {
                            Rectangle().fill(Theme.paper).frame(width: 27, height: 19)
                        }
                        need("Würfel oder Figuren in Rot, Gelb, Grün und Blau") {
                            LazyVGrid(columns: [GridItem(.fixed(11), spacing: 3), GridItem(.fixed(11))], spacing: 3) {
                                ForEach(PieceColor.allCases, id: \.self) { RoundedRectangle(cornerRadius: 2.5).fill($0.paint).frame(width: 11, height: 11) }
                            }
                        }
                        need("Ein Glas zum Anlehnen für das iPhone") {
                            ZStack {
                                RoundedRectangle(cornerRadius: 1.5).strokeBorder(Theme.paper.opacity(0.6), lineWidth: 1.5).frame(width: 12, height: 18).offset(x: 5, y: 2)
                                RoundedRectangle(cornerRadius: 2).fill(Theme.paper).frame(width: 4.5, height: 25).rotationEffect(.degrees(16)).offset(x: -6)
                            }
                        }
                    }
                    if AppModel.hasCamera {
                        Text("Die Bilder der Kamera bleiben auf dem iPhone.")
                            .font(.footnote)
                            .foregroundStyle(Theme.paper.opacity(0.65))
                    } else {
                        Text("Auf diesem Gerät läuft nur die Demo, es kennt kein ARKit.")
                            .font(.footnote)
                            .foregroundStyle(Theme.amber)
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(.vertical, 8)
            }
            .scrollBounceBehavior(.basedOnSize)
            .plainEdges()
            Button { model.start() } label: {
                Text(AppModel.hasCamera ? "Start" : "Demo ansehen").frame(maxWidth: .infinity)
            }
            .buttonStyle(RoomButton(main: true))
            .padding(.vertical, 12)
        }
        .padding(.horizontal, 22)
        .frame(maxWidth: 560)
        .frame(maxWidth: .infinity)
    }

    private func need(_ text: String, @ViewBuilder _ picture: () -> some View) -> some View {
        HStack(alignment: .center, spacing: 14) {
            picture().frame(width: 32, height: 28).accessibilityHidden(true)
            Text(text).font(.body).fixedSize(horizontal: false, vertical: true)
        }
        .accessibilityElement(children: .combine)
    }
}

/// The table as the phone sees it: the sheet, four dice, the beam. Drawn with the same projection as in the game.
private struct TableScene: View {
    @Environment(\.calm) private var still
    private static let dice: [(PieceColor, Double, Double, Double)] = [(.blau, 21.5, 15, 0.5), (.gelb, 9.5, 14, 0.2), (.gruen, 23, 6, 1.1), (.rot, 7, 5.5, 0.8)]

    var body: some View {
        TimelineView(.animation(paused: still)) { _ in
            Canvas { pen, size in
                let now = still ? 0.55 : CACurrentMediaTime(), painter = Self.painter(size)
                let glow = Gradient(colors: [Theme.sea.opacity(0.5), Theme.sea.opacity(0)])
                let middle = painter.at(14.85, 10.5) ?? .zero
                pen.fill(Path(CGRect(origin: .zero, size: size)), with: .radialGradient(glow, center: middle, startRadius: 0, endRadius: min(size.width * 0.75, size.height * 0.53)))
                var shadow = pen
                shadow.addFilter(.shadow(color: .black.opacity(0.6), radius: 18, y: 10))
                shadow.fill(painter.outline(), with: .color(Theme.paper))
                painter.radar(pen, now: now, level: 1, still: false)
                for (color, x, y, _) in Self.dice {
                    let echo = painter.echo(x, y, now)
                    painter.mark(pen, x, y, radius: 1.9 + 1.6 * (1 - echo), color: color.paint, width: 0.3, opacity: echo * echo)
                }
                for (color, x, y, turn) in Self.dice { die(pen, painter, color.paint, x, y, turn) }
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
