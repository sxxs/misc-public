import Foundation
import XCTest
import RadarGame
import RadarScene
import RadarTypes
import RadarVision

/// A ray traced table with the whole app above it except camera, screen and speaker: corners, sheet, eyes, game.
/// Only public functions are used, in the order in which the app uses them.
final class Table {
    var game = Game(settings: Settings())
    var things: [Thing] = []
    var light = Light.day
    var lidar = true
    var table = wood
    /// Where the phone is at a time. Leaning phones answer with the same place every time.
    var camera: (Double) -> SceneCamera
    private(set) var now = 50.0
    private(set) var fit: SheetFit?
    /// Where the app believes the sheet
    private(set) var sheet: Sheet?
    /// Everything the game has asked for so far
    private(set) var effects: [Effect] = []
    private var seed = 0
    private let step = 0.11

    init(_ camera: @escaping (Double) -> SceneCamera) { self.camera = camera }

    /// The origin of ARKit lies somewhere in the room and its x axis points anywhere
    static func pose(_ camera: SceneCamera) -> CameraPose {
        var out = camera.pose
        let t = out.transform, turn = 2.1
        for c in 0..<4 {
            out.transform[4 * c] = cos(turn) * t[4 * c] + sin(turn) * t[4 * c + 2]
            out.transform[4 * c + 2] = -sin(turn) * t[4 * c] + cos(turn) * t[4 * c + 2]
        }
        out.transform[12] -= 0.9; out.transform[13] += 1.4; out.transform[14] += 2.3
        return out
    }

    /// Corners as Vision finds them, a few px off, then like the app: refine, place, tell the game
    /// `like`: the sheet set before, whose front edge has to stay the front edge.
    func placeSheet(off: Double = 4, like old: Sheet? = nil, file: StaticString = #filePath, line: UInt = #line) {
        let c = camera(now), image = render(c, [], light: light, seed: 991, table: table)
        var random = SceneRandom(17)
        let found = [2, 0, 3, 1].map { i in Vec2(c.corners[i].x + random.next(-off, off), c.corners[i].y + random.next(-off, off)) }
        switch RadarVision.placeSheet(corners: refineCorners(found, image: image, reach: 10), camera: Self.pose(c), size: nil) {
        case .success(let fit):
            self.fit = fit
            sheet = old.map { fit.sheet.facing(like: $0) } ?? fit.sheet
            XCTAssertEqual(sheet?.size, c.size, file: file, line: line)
            effects += game.sheetPlaced(now: now, size: sheet!.size)
        case .failure(let why): XCTFail("no sheet: \(why)", file: file, line: line)
        }
    }

    /// Somebody pushes the sheet by so many cm. The scene is drawn from the sheet, so the place where the app believes it moves.
    func push(_ x: Double, _ y: Double) {
        guard var sheet else { return }
        func moved(_ o: Double, _ r: Double, _ b: Double) -> Double { o - (x * r + y * b) / 100 }
        sheet.origin = Vec3(moved(sheet.origin.x, sheet.right.x, sheet.back.x), moved(sheet.origin.y, sheet.right.y, sheet.back.y), moved(sheet.origin.z, sheet.right.z, sheet.back.z))
        self.sheet = sheet
    }

    /// Looks for so many seconds. Returns what the game wants done meanwhile.
    @discardableResult
    func run(_ seconds: Double) -> [Effect] {
        guard let sheet else { return [] }
        let times = Array(stride(from: now + step, through: now + seconds + 1e-9, by: step))
        let cameras = times.map(camera), first = seed, things = things, light = light, lidar = lidar, table = table
        seed += times.count
        // The pictures of one stretch are computed side by side, otherwise a round takes minutes
        var pictures = [(PixelImage, DepthMap?)?](repeating: nil, count: times.count)
        pictures.withUnsafeMutableBufferPointer { all in
            nonisolated(unsafe) let all = all
            DispatchQueue.concurrentPerform(iterations: times.count) { i in
                all[i] = (render(cameras[i], things, light: light, noise: 3, seed: first + i, table: table), lidar ? noisy(renderDepth(cameras[i], things), first + i) : nil)
            }
        }
        var out: [Effect] = []
        for (i, time) in times.enumerated() {
            now = time
            let view = SheetView(sheet: sheet, camera: Self.pose(cameras[i])), (image, depth) = pictures[i]!
            out += game.step(now: now, eyes: FrameEyes(image: image, depth: depth, view: view),
                             trackingTrouble: view.sees(rim: game.settings.margin) ? nil : "Blatt nicht ganz im Bild", always: false)
        }
        effects += out
        return out
    }

    /// A hand reaches over the sheet, afterwards the new things lie there
    func change(_ new: [Thing]) {
        let old = things
        for y in [-3.0, 6] { things = old + [.hand(15, y, lift: 3)]; run(step) }
        things = new
        run(step)
    }

    /// Until the game leaves the phase
    @discardableResult
    func wait(_ phase: Phase, _ seconds: Double = 3, file: StaticString = #filePath, line: UInt = #line) -> [Effect] {
        var out: [Effect] = []
        let end = now + seconds
        while game.phase == phase, now < end { out += run(4 * step) }
        XCTAssertNotEqual(game.phase, phase, "stuck: \(game.hint)", file: file, line: line)
        return out
    }

    /// Sheet, colours, pattern, clearing: afterwards the copy may be built
    func reachRebuild(_ pattern: [Thing], file: StaticString = #filePath, line: UInt = #line) {
        reachPattern(file: file, line: line)
        change(pattern)
        run(0.4)
        XCTAssertTrue(game.canTap, file: file, line: line)
        effects += game.tap(now: now)
        wait(.pattern, file: file, line: line)
        change([])
        wait(.clearing, file: file, line: line)
        XCTAssertEqual(game.phase, .rebuild, file: file, line: line)
    }

    func reachPattern(file: StaticString = #filePath, line: UInt = #line) {
        placeSheet(file: file, line: line)
        wait(.empty, file: file, line: line)
        change([.die(.rot, 4.5, 6), .die(.gelb, 11, 13, turn: 0.6), .pawn(.gruen, 18, 7), .pawn(.blau, 24.5, 13)])
        wait(.colors, file: file, line: line)
        XCTAssertEqual(game.learned?.map(\.color), PieceColor.allCases, file: file, line: line)
    }

    /// Waits for the check and returns its score. An earlier score is heard to its end first.
    func check(_ seconds: Double = 9, file: StaticString = #filePath, line: UInt = #line) -> Score? {
        let before = game.checks, round = game.round
        var out: [Effect] = []
        let end = now + seconds
        while game.checks == before, game.round == round, now < end { out += run(4 * step) }
        let score = scores(out).first
        XCTAssertNotNil(score, "no answer: \(game.hint)", file: file, line: line)
        return score
    }

    var words: [String] { effects.compactMap { if case .speak(let s) = $0 { s } else { nil } } }
}

func scores(_ effects: [Effect]) -> [Score] { effects.compactMap { if case .play(let s) = $0 { s } else { nil } } }

/// 1 cm of noise and a rim of little confidence, roughly what is known of the sensor
private func noisy(_ depth: DepthMap, _ seed: Int) -> DepthMap {
    var out = depth, random = SceneRandom(seed)
    for i in out.metres.indices {
        out.metres[i] += Float(0.01 * (-2 * log(1 - random.next())).squareRoot() * cos(2 * .pi * random.next()))
        if i % depth.width < 3 { out.confidence[i] = 0 }
    }
    return out
}

func place(_ t: Thing) -> (color: PieceColor, at: Vec2)? {
    switch t {
    case let .die(c, x, y, _, _): (c, Vec2(x, y))
    case let .pawn(c, x, y, _): (c, Vec2(x, y))
    case .hand: nil
    }
}

/// Every thing has been found with its colour and lies where it lies. Colours must not repeat.
func assertPlaces(_ found: [(color: PieceColor, at: Vec2)], _ things: [Thing], within cm: Double, file: StaticString = #filePath, line: UInt = #line) {
    let want = things.compactMap(place)
    XCTAssertEqual(found.map(\.color.rawValue).sorted(), want.map(\.color.rawValue).sorted(), file: file, line: line)
    for w in want {
        guard let f = found.first(where: { $0.color == w.color }) else { continue }
        XCTAssertLessThan(hypot(f.at.x - w.at.x, f.at.y - w.at.y), cm, "\(w.color)", file: file, line: line)
    }
}
