import Foundation
import XCTest
import RadarScene
import RadarTypes
@testable import RadarVision

final class RestTests: XCTestCase {
    private func sample(_ c: SceneCamera, _ things: [Thing], light: Light = .day, noise: Double = 6, seed: Int, exposure: Double = 1) -> [Float] {
        FrameEyes(image: render(c, things, light: light, noise: noise, seed: seed, exposure: exposure), depth: nil, view: trueView(c)).sample()
    }

    func testNoiseAndBrightnessAreRest() {
        let c = lean(), empty = sample(c, [], seed: 1)
        XCTAssertLessThanOrEqual(motion(empty, sample(c, [], seed: 2)), settings.motionShare)
        XCTAssertLessThanOrEqual(motion(empty, sample(c, [], seed: 3, exposure: 0.85)), settings.motionShare, "exposure follows")
        XCTAssertGreaterThan(motion(empty, sample(c, [.die(.gelb, 5, 18.5, size: 1.2)], seed: 4)), settings.motionShare, "yellow die at the back")
        XCTAssertGreaterThan(motion(empty, sample(c, [.die(.gelb, 1.3, 1.3, size: 1.2)], seed: 4)), settings.motionShare, "yellow die in the corner")
        XCTAssertGreaterThan(motion(sample(c, [.die(.rot, 15, 10)], seed: 5), sample(c, [.die(.rot, 15.7, 10)], seed: 6)), settings.motionShare, "pushed by 7 mm")
    }

    /// The camera shakes and ARKit follows: the scene rests. The edges of dice are the critical part, because their tops
    /// move against the sheet.
    func testShakingCameraIsRestAndAPushedDieIsMotion() {
        var random = SceneRandom(31), still: [Double] = [], pushed: [Double] = []
        for i in 0..<16 {
            let c = lean(height: random.next(12, 25), dist: random.next(27, 36), side: random.next(-5, 5), roll: i % 2 == 0 ? 0 : 90)
            var d = c
            d.side += random.next(-0.3, 0.3); d.dist += random.next(-0.3, 0.3); d.height += random.next(-0.3, 0.3)
            d.roll += random.next(-1, 1); d.aim += random.next(-0.03, 0.03)
            let light: Light = i % 4 < 2 ? .day : .evening, x = random.next(5, 24), y = random.next(5, 16)
            let rest: [Thing] = [.die(.rot, 3, 3, turn: 0.3), .pawn(.blau, 27, 4), .die(.gruen, 15, 18.5)]
            let a = sample(c, rest + [.die(.gelb, x, y)], light: light, seed: i)
            still.append(motion(a, sample(d, rest + [.die(.gelb, x, y)], light: light, seed: 50 + i)))
            pushed.append(motion(a, sample(d, rest + [.die(.gelb, x + (i % 3 == 0 ? 1.5 : 0), y + (i % 3 == 0 ? 0 : 1.5))], light: light, seed: 50 + i)))
        }
        print(String(format: "motion with a camera shaking by 3 mm: at most %.2f %%; a die moved by 1.5 cm: at least %.2f %%", still.max()!, pushed.min()!))
        XCTAssertLessThanOrEqual(still.max()!, settings.motionShare)
        XCTAssertGreaterThan(pushed.min()!, settings.motionShare)
    }

    func testGridIsFixedAndEndsWithThePicture() {
        let near = lean(dist: 12), far = lean()
        XCTAssertFalse(trueView(near).wholeSheetVisible)
        let a = sample(near, [], seed: 1), b = sample(far, [], seed: 1)
        XCTAssertEqual(a.count, b.count)
        XCTAssertTrue(a.contains(where: \.isNaN) && a.contains { !$0.isNaN })
        XCTAssertFalse(b.contains(where: \.isNaN))
        XCTAssertEqual(b.reduce(0, +) / Float(b.count), 1, accuracy: 1e-3)
    }

    func testDrift() throws {
        for roll in [0.0, 90] {
            let c = lean(dist: roll == 0 ? 30 : 42, roll: roll), v = trueView(c)
            for light in [Light.day, .evening] {
                let d = try XCTUnwrap(FrameEyes(image: render(c, four, light: light, noise: 5), depth: nil, view: v).drift())
                XCTAssertLessThan(d, 0.1)
            }
            // The sheet was pushed, the app still believes in the old place
            for (x, y) in [(0.01, 0.0), (0, 0.01), (-0.006, 0), (0, -0.006)] {
                var s = trueSheet(.landscape)
                s.origin.x += x; s.origin.z += y
                let d = try XCTUnwrap(FrameEyes(image: render(c, four, noise: 5), depth: nil, view: SheetView(sheet: s, camera: c.pose)).drift(), "\(x) \(y)")
                XCTAssertEqual(d, 100 * max(abs(x), abs(y)), accuracy: 0.15, "\(x) \(y) roll \(roll)")
            }
        }
    }

    /// Pushed farther than the search reaches: two edges still lie on their own line, that must not count as "in place"
    func testDriftOfASheetThatIsFarOff() throws {
        let grey = Vec3(0.3, 0.3, 0.3)
        for c in [lean(), lean(dist: 42, roll: 90)] { for table in [wood, grey] {
            let image = render(c, four, noise: 5, table: table)
            XCTAssertLessThan(try XCTUnwrap(FrameEyes(image: image, depth: nil, view: trueView(c)).drift()), 0.1)
            for (x, y) in [(0.024, 0.0), (0.03, 0), (0, 0.03), (0.05, 0), (0, -0.05), (0.032, 0.032), (-0.04, 0.03)] {
                var s = trueSheet(.landscape)
                s.origin.x += x; s.origin.z += y
                let d = FrameEyes(image: image, depth: nil, view: SheetView(sheet: s, camera: c.pose)).drift()
                XCTAssertGreaterThan(try XCTUnwrap(d, "\(x) \(y)"), 1.2, "\(x) \(y) roll \(c.roll)")
            }
            // Turned by 6 degrees around its middle: the middle of every edge stays where it is
            let a = 0.105, u = V(cos(a), 0, -sin(a)), w = V(-sin(a), 0, -cos(a)), o = V(0.1485, 0, -0.105) - 0.1485 * u - 0.105 * w
            let turned = Sheet(size: .landscape, origin: Vec3(o), right: Vec3(u), back: Vec3(w), up: Vec3(0, 1, 0))
            XCTAssertGreaterThan(try XCTUnwrap(FrameEyes(image: image, depth: nil, view: SheetView(sheet: turned, camera: c.pose)).drift()), 1.0)
        } }
        // A white table: looked, but there is no edge
        let white = PixelImage(width: 960, height: 720, pixels: [UInt8](repeating: 225, count: 960 * 720 * 4))
        XCTAssertEqual(FrameEyes(image: white, depth: nil, view: trueView(lean())).drift(), .infinity)
    }
}

final class DepthTests: XCTestCase {
    private let views = [lean(), lean(roll: 90), lean(height: 25, dist: 20, side: 5), lean(height: 45, dist: -7)]

    private func see(_ c: SceneCamera, _ things: [Thing], _ depth: DepthMap?, _ known: [LearnedColor]?, light: Light = .day) -> Sight {
        look(c, things, trueView(c), known, light: light, depth: depth)
    }

    func testRaisedHand() {
        var noise = Noise(3)
        for (i, c) in views.enumerated() {
            for (x, y, lift) in [(8.0, 3.0, 2.0), (22, 12, 0.5), (15, 5, 6)] {
                let things: [Thing] = [.hand(x, y, lift: lift)]
                XCTAssertTrue(see(c, things, noise.on(renderDepth(c, things), cm: 0.5), nil).raised, "view \(i), hand at \(x)|\(y) raised by \(lift)")
            }
        }
        // Between camera and sheet without being above it: hides pieces all the same
        let c = lean(), things: [Thing] = [.hand(15, -10, lift: 4)]
        XCTAssertTrue(see(c, things, renderDepth(c, things), nil).raised)
    }

    func testPawnsAndNoiseAreNoHand() {
        var noise = Noise(4)
        let pawns: [Thing] = [.pawn(.rot, 4, 6), .pawn(.gelb, 11, 12), .pawn(.gruen, 18, 7), .pawn(.blau, 25, 13), .pawn(.rot, 14, 3)]
        for (i, c) in views.enumerated() { for things in [[], pawns] { for _ in 0..<5 {
            let seen = see(c, things, noise.on(renderDepth(c, things), cm: 1), nil)
            XCTAssertFalse(seen.blocked, "view \(i), \(things.count) pawns")
            XCTAssertEqual(seen.pieces.count, things.count, "view \(i)")
        } } }
    }

    func testMeasuredHeight() throws {
        let c = lean(height: 25, dist: 20), v = trueView(c), known = learnt(c, v), things: [Thing] = [.die(.rot, 8, 6, size: 1.6), .pawn(.blau, 20, 8, height: 3)]
        let seen = see(c, things, renderDepth(c, things), known)
        XCTAssertEqual(try XCTUnwrap(seen.pieces.first { $0.color == .rot }?.measuredHeight), 1.6, accuracy: 0.3)
        XCTAssertEqual(try XCTUnwrap(seen.pieces.first { $0.color == .blau }?.measuredHeight), 2.7, accuracy: 0.5)
        XCTAssertNil(see(c, things, nil, known).pieces.first?.measuredHeight)
    }

    /// Too little reliable depth: back to the colour of the skin
    func testUnreliableDepthDoesNotCount() {
        let c = lean(), v = trueView(c), things: [Thing] = [.hand(22, 12)], known = learnt(c, v)
        var low = renderDepth(c, [.hand(15, 5, lift: 6)]), holes = low, broken = low
        low.confidence = low.confidence.map { _ in 0 }
        holes.metres = holes.metres.enumerated().map { $0 % 3 == 0 ? $1 : $0 % 3 == 1 ? 0 : .nan }
        broken.metres.removeLast()
        for depth in [low, holes, broken, DepthMap(width: 0, height: 0, metres: [])] {
            XCTAssertFalse(see(c, [], depth, known).blocked, "nothing raised")
            XCTAssertTrue(see(c, things, depth, known).blocked, "skin")
        }
        // Without a confidence map every value counts
        var plain = renderDepth(c, [.hand(15, 5, lift: 6)])
        plain.confidence = []
        XCTAssertTrue(see(c, [], plain, known).raised)
    }

    /// Mixed light paints a warm patch on the paper: a hand by its colour, but the depth knows better
    func testWarmPatchOnThePaper() {
        let c = lean(), v = trueView(c), known = learnt(c, v)
        var image = render(c, [], noise: 3), noise = Noise(8)
        for y in 0..<image.height { for x in 0..<image.width {
            guard let s = v.toSheet(Vec2(Double(x), Double(y))), hypot(s.x - 15, s.y - 9) < 5 else { continue }
            let i = (y * image.width + x) * 4
            image.pixels[i + 1] = UInt8(Double(image.pixels[i + 1]) * 0.86); image.pixels[i + 2] = UInt8(Double(image.pixels[i + 2]) * 0.74)
        } }
        XCTAssertTrue(FrameEyes(image: image, depth: nil, view: v).look(colors: known, settings: settings).blocked)
        let depth = noise.on(renderDepth(c, []), cm: 1)
        XCTAssertEqual(FrameEyes(image: image, depth: depth, view: v).look(colors: known, settings: settings), Sight())
    }

    /// A hand that lies flat stays below handHeight, but its colour counts because it stands above the paper
    func testFlatHandWithDepth() {
        var noise = Noise(9)
        for light in [Light.day, .evening] { for c in [lean(), lean(roll: 90)] {
            let known = learnt(c, trueView(c), light: light)
            for (x, y) in [(8.0, 3.0), (22, 12), (15, -4)] {
                let things: [Thing] = [.hand(x, y, lift: -0.5)], depth = noise.on(renderDepth(c, things), cm: 0.5)
                XCTAssertTrue(see(c, things, depth, known, light: light).blocked, "hand at \(x)|\(y)")
            }
        } }
    }
}
