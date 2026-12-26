import Foundation
import XCTest
import RadarScene
import RadarTypes
@testable import RadarVision

/// A bare table with four marks, seen by a phone that leans on something
struct Setup {
    var camera: SceneCamera
    var board: Board
    var light: Light
    /// Front left, front right, back right, back left; the sheet of the camera is their frame
    var corners: [Vec2]
    var marks: [Thing]
    var things: [Thing] = []

    /// Its place is exactly known, for tests of what comes later; the colours are those the picture shows
    var field: Field {
        let view = trueView(camera), seen = findMarks(picture([], seed: 77), camera: camera.pose, plane: truePlane, settings: settings)
        guard case .success(let f) = placeField(marks: zip(corners, marks).map { p, m in
            let at = view.toImage(p.x, p.y)!, usual: [PieceColor: Double] = [.rot: 0, .gelb: 50, .gruen: 135, .blau: 220]
            var mark = MarkSeen(foot: at, color: color(m), hue: usual[color(m)!]!, saturation: 0.8)
            if let found = seen.first(where: { distance($0.foot, at) < 25 && $0.color == mark.color }) { (mark.hue, mark.saturation, mark.height) = (found.hue, found.saturation, found.height) }
            return mark
        }, camera: camera.pose, plane: truePlane) else { fatalError("no field") }
        return f
    }

    /// In the evening the camera exposes longer, as phones do
    func picture(_ extra: [Thing]? = nil, noise: Double = 3, seed: Int = 1, exposure: Double = 1) -> PixelImage {
        render(camera, marks + (extra ?? things), light: light, noise: noise, seed: seed, exposure: exposure * (light == .evening ? 1.6 : 1), board: board)
    }

    func depth(_ extra: [Thing]? = nil, cm: Double = 0.2, seed: Int = 1) -> DepthMap {
        roughDepth(renderDepth(camera, marks + (extra ?? things)), camera, cm: cm, seed: seed)
    }

    /// What the app learns while the field is empty: three pictures
    func learnt(_ field: Field, pose: CameraPose? = nil) -> TableLook {
        var look = TableLook(field: field)
        for i in 0..<3 { look.add(picture([], seed: 900 + i), view: SheetView(sheet: field.sheet, camera: pose ?? camera.pose), field: field) }
        return look
    }
}

let truePlane = TablePlane(point: Vec3(0, 0, 0), normal: Vec3(0, 1, 0))

/// The point of a field in the coordinates of the scene, cm. Only for poses that were not moved by `elsewhere`.
func inScene(_ sheet: Sheet, _ x: Double, _ y: Double) -> Vec3 {
    let p = V(sheet.origin) + (x * V(sheet.right) + y * V(sheet.back)) / 100
    return Vec3(100 * p.x, -100 * p.z, 100 * p.y)
}

/// The sheet as it seems to lie when the tracking is off: shifted by cm along its axes, up, and turned around its middle
func shifted(_ s: Sheet, _ x: Double, _ y: Double, up: Double = 0, turn: Double = 0) -> Sheet {
    let r = V(s.right), b = V(s.back), u = V(s.up), m = V(s.origin) + s.size.width / 200 * r + s.size.depth / 200 * b
    let r2 = cos(turn) * r + sin(turn) * b, b2 = cos(turn) * b - sin(turn) * r
    let o = m - s.size.width / 200 * r2 - s.size.depth / 200 * b2 + (x * r + y * b + up * u) / 100
    return Sheet(size: s.size, origin: Vec3(o), right: Vec3(r2), back: Vec3(b2), up: s.up)
}

extension Setup {
    /// A random table, 20 to 45 cm wide, seen at 15 to 40 degrees, phone upright or lying
    init(_ random: inout SceneRandom, _ i: Int, colors: [PieceColor] = [.gelb, .gruen, .blau, .rot], pawns: Bool? = nil) {
        light = i % 2 == 0 ? .day : .evening
        board = Board()
        board.seed = i; board.turn = random.next(0, 3.1); board.plank = random.next(3, 8); board.contrast = random.next(0.5, 1.1)
        let k = random.next(0.75, 1.1)
        board.paint = Vec3(0.55 * k, 0.38 * k, random.next(0.15, 0.19) * k)
        board.yellow = Vec3(0.86, random.next(0.6, 0.7), 0.02)
        if i % 5 == 4 { board.window = nil } else {
            let x = random.next(-120, 60)
            board.window!.x0 = x; board.window!.x1 = x + random.next(60, 130)
            board.window!.z0 = random.next(50, 110); board.window!.z1 = board.window!.z0 + random.next(60, 120)
        }
        var c: SceneCamera, q: [Vec2]
        repeat {
            let size = SheetSize(width: random.next(20, 45), depth: random.next(18, 32)), angle = random.next(15, 40) * .pi / 180, far = random.next(26, 55)
            c = lean(height: far * sin(angle), dist: far * cos(angle) - size.depth / 2, side: random.next(-8, 8), size: size,
                     roll: random.next(-4, 4) + (i % 4 >= 2 ? 90 : 0), f: 0.74, aim: random.next(0.35, 0.55))
            if i % 3 == 0 { c = real(c) }
            let j = 0.12 * size.width
            q = [Vec2(random.next(0, j), random.next(0, j)), Vec2(size.width - random.next(0, j), random.next(0, j)),
                 Vec2(size.width - random.next(0, j), size.depth - random.next(0, j)), Vec2(random.next(0, j), size.depth - random.next(0, j))]
        } while c.dist < 5 || !q.allSatisfy { p in [0.0, 3].allSatisfy { z in
            let s = c.see(Vec3(p.x, p.y, z))
            return s.x > 15 && s.y > 15 && s.x < Double(c.width - 15) && s.y < Double(c.tall - 15)
        } }
        camera = c; corners = q
        let pawn = pawns ?? (random.next() < 0.5)
        marks = zip(q, colors).map { p, id in pawn ? .pawn(id, p.x, p.y, height: 2.5) : .die(id, p.x, p.y, turn: random.next(0, 1.5), size: random.next(1.3, 1.7)) }
    }

    /// Pieces that stand free: not behind one another nor behind a mark
    func scatter(_ random: inout SceneRandom, _ count: Int) -> [Thing] {
        var out: [Thing] = []
        let outline = Outline(corners), cam = camera.position
        var tries = 0
        while out.count < count, tries < 5000 {
            tries += 1
            let x = random.next(0, camera.size.width), y = random.next(0, camera.size.depth)
            guard outline.inner(x, y) > 0.8 else { continue }
            let a = atan2(x - cam.x, y - cam.y), far = hypot(x - cam.x, y - cam.y)
            if out.map(place).contains(where: { abs(atan2($0.x - cam.x, $0.y - cam.y) - a) * far < 2.4 }) { continue }
            if marks.map(place).contains(where: { hypot($0.x - x, $0.y - y) < 3 || abs(atan2($0.x - cam.x, $0.y - cam.y) - a) * far < 2 }) { continue }
            let id = PieceColor.allCases[Int(random.next() * 4)]
            out.append(random.next() < 0.5 ? .die(id, x, y, turn: random.next(0, 1.5), size: random.next(1.2, 1.7)) : .pawn(id, x, y, height: random.next(2.3, 3)))
        }
        return out
    }
}

/// Scenes are computed side by side, otherwise the tests take many minutes
func sideBySide<R: Sendable>(_ count: Int, _ body: @Sendable (Int) -> R) -> [R] {
    var out = [R?](repeating: nil, count: count)
    out.withUnsafeMutableBufferPointer { all in
        nonisolated(unsafe) let all = all
        DispatchQueue.concurrentPerform(iterations: count) { all[$0] = body($0) }
    }
    return out.map { $0! }
}
