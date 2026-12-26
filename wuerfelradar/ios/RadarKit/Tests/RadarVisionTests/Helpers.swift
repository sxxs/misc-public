import Foundation
import XCTest
import RadarScene
import RadarTypes
@testable import RadarVision

let settings = Settings()

/// The true place of the sheet for SceneCamera.pose
func trueSheet(_ size: SheetSize) -> Sheet {
    Sheet(size: size, origin: Vec3(0, 0, 0), right: Vec3(1, 0, 0), back: Vec3(0, 0, -1), up: Vec3(0, 1, 0))
}

func trueView(_ camera: SceneCamera) -> SheetView { SheetView(sheet: trueSheet(camera.size), camera: camera.pose) }

/// The phone leans against something, sensor image upright or on its side
func lean(height: Double = 13, dist: Double = 30, side: Double = 0, size: SheetSize = .landscape, roll: Double = 0, f: Double = 0.78,
          width: Int = 960, tall: Int = 720, aim: Double = 0.4) -> SceneCamera {
    SceneCamera(height: height, dist: dist, side: side, size: size, roll: roll, f: f, width: width, tall: tall, aim: aim)
}

/// Principal point and pixels as ARKit reports them for real lenses
func real(_ camera: SceneCamera) -> SceneCamera {
    var c = camera
    c.shift = Vec2(13, -9); c.fyByFx = 1.01
    return c
}

func visible(_ camera: SceneCamera) -> Bool {
    camera.corners.allSatisfy { $0.x >= 0 && $0.y >= 0 && $0.x <= Double(camera.width - 1) && $0.y <= Double(camera.tall - 1) }
}

func distance(_ a: Vec2, _ b: Vec2) -> Double { ((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y)).squareRoot() }

/// Another place for the origin of ARKit and another direction of its x axis: nothing may depend on them
func elsewhere(_ pose: CameraPose, turn: Double = 0.7, shift: Vec3 = Vec3(1.3, -0.8, 2.1)) -> CameraPose {
    var out = pose
    for c in 0..<4 {
        let x = pose.transform[4 * c], z = pose.transform[4 * c + 2]
        out.transform[4 * c] = cos(turn) * x + sin(turn) * z
        out.transform[4 * c + 2] = -sin(turn) * x + cos(turn) * z
    }
    out.transform[12] += shift.x; out.transform[13] += shift.y; out.transform[14] += shift.z
    return out
}

let four: [Thing] = [.die(.rot, 4, 6), .die(.gelb, 11, 12, turn: 0.6), .pawn(.gruen, 18, 7), .pawn(.blau, 25, 13)]

func color(_ t: Thing) -> PieceColor? {
    switch t {
    case let .die(c, _, _, _, _): return c
    case let .pawn(c, _, _, _): return c
    case let .fallen(c, _, _, _): return c
    case .hand: return nil
    }
}
func place(_ t: Thing) -> Vec2 {
    switch t {
    case let .die(_, x, y, _, _): return Vec2(x, y)
    case let .pawn(_, x, y, _): return Vec2(x, y)
    case let .hand(x, y, _): return Vec2(x, y)
    case let .fallen(_, x, y, _): return Vec2(x, y)
    }
}
func colors(_ list: [Thing]) -> [String] { list.compactMap { color($0)?.rawValue }.sorted() }
func colors(_ list: [Piece]) -> [String] { list.compactMap { $0.color?.rawValue }.sorted() }

/// The four things of `four` from left to right, named by hand: learning itself belongs to RadarGame
func learn(_ eyes: FrameEyes, _ order: [PieceColor] = [.rot, .gelb, .gruen, .blau], file: StaticString = #filePath, line: UInt = #line) -> [LearnedColor] {
    let seen = eyes.look(colors: nil, settings: settings).pieces.sorted { $0.x < $1.x }
    XCTAssertEqual(seen.count, 4, "pieces to learn from", file: file, line: line)
    return zip(order, seen).map { LearnedColor(color: $0, hue: $1.hue, saturation: $1.saturation) }
}

func learnt(_ camera: SceneCamera, _ view: SheetView, light: Light = .day) -> [LearnedColor] {
    learn(FrameEyes(image: render(camera, four, light: light), depth: nil, view: view))
}

func look(_ camera: SceneCamera, _ things: [Thing], _ view: SheetView, _ colors: [LearnedColor]?, light: Light = .day,
          noise: Double = 3, seed: Int = 1, depth: DepthMap? = nil) -> Sight {
    FrameEyes(image: render(camera, things, light: light, noise: noise, seed: seed), depth: depth, view: view).look(colors: colors, settings: settings)
}

/// Distance of every thing to the piece of its colour, best assignment by trying; infinity where one is missing
func errors(_ things: [Thing], _ pieces: [Piece]) -> [Double] {
    var out: [Double] = []
    for c in PieceColor.allCases {
        let want = things.filter { color($0) == c }.map(place), have = pieces.filter { $0.color == c }.map { Vec2($0.x, $0.y) }
        var best: [Double]?
        func walk(_ i: Int, _ left: [Vec2], _ sum: [Double]) {
            if i == want.count { if best == nil || sum.reduce(0, +) < best!.reduce(0, +) { best = sum }; return }
            if left.isEmpty { walk(i + 1, left, sum + [.infinity]) }
            for j in left.indices { var rest = left; let p = rest.remove(at: j); walk(i + 1, rest, sum + [distance(want[i], p)]) }
        }
        walk(0, have, [])
        out += best ?? []
    }
    return out
}

func median(_ list: [Double]) -> Double { list.sorted()[list.count / 2] }

/// Share of the sheet that differs, percent. The game has the same formula (Core.motion in the web version).
func motion(_ a: [Float], _ b: [Float]) -> Double {
    var n = 0, moved = 0
    for (p, q) in zip(a, b) where !p.isNaN && !q.isNaN { n += 1; if abs(Double(p - q)) > settings.motionDiff { moved += 1 } }
    return n > 0 ? 100 * Double(moved) / Double(n) : 100
}

/// Quarter turns clockwise of the picture, with the camera pose that belongs to it
func turned(_ image: PixelImage, _ pose: CameraPose) -> (PixelImage, CameraPose) {
    let W = image.width, H = image.height
    var out = PixelImage(width: H, height: W, pixels: [UInt8](repeating: 0, count: W * H * 4))
    for y in 0..<H { for x in 0..<W { for j in 0..<4 { out.pixels[(x * H + H - 1 - y) * 4 + j] = image.pixels[(y * W + x) * 4 + j] } } }
    let t = pose.transform
    // new x of the image is the old "up", new "up" is the old -x ... seen from the turned sensor
    let right = Array(t[4..<8]), up = t[0..<4].map { -$0 }
    return (out, CameraPose(width: H, height: W, fx: pose.fy, fy: pose.fx, cx: Double(H - 1) - pose.cy, cy: pose.cx,
                            transform: right + up + Array(t[8...])))
}

struct Noise {
    var random: SceneRandom
    init(_ seed: Int) { random = SceneRandom(seed) }
    mutating func gauss() -> Double { (-2 * log(1 - random.next())).squareRoot() * cos(2 * .pi * random.next()) }
    mutating func on(_ depth: DepthMap, cm: Double) -> DepthMap {
        var out = depth
        for i in out.metres.indices { out.metres[i] += Float(cm / 100 * gauss()) }
        return out
    }
}
