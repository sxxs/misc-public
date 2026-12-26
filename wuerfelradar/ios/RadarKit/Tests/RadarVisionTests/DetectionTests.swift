import Foundation
import XCTest
import RadarScene
import RadarTypes
@testable import RadarVision

/// Detection on ray traced pictures. Good results here are necessary, not sufficient: real paint shines, real lamps mix
/// their colours, and real lenses distort.
final class DetectionTests: XCTestCase {
    /// 60 leaned setups, half of them with the phone held upright (sensor image on its side), random dice and pawns
    func testRandomSetups() throws {
        var random = SceneRandom(2026), tapped: [Double] = [], refined: [Double] = [], unclear = 0, times: [Double] = []
        let ids: [PieceColor] = [.rot, .gelb, .gruen, .blau]
        for i in 0..<60 {
            let light: Light = i % 2 == 0 ? .day : .evening, upright = i % 4 >= 2
            var c: SceneCamera
            repeat {
                c = lean(height: random.next(11, 18), dist: random.next(24, 42), side: random.next(-6, 6), size: upright && i % 8 >= 4 ? .portrait : .landscape,
                         roll: random.next(-4, 4) + (upright ? 90 : 0))
                if i % 3 == 0 { c = real(c) }
            } while !visible(c) || trueView(c).angle < 13
            var things: [Thing] = []
            while things.count < 3 {
                let x = random.next(2, c.size.width - 2), y = random.next(2, c.size.depth - 2), a = atan2(x - c.position.x, y - c.position.y)
                if things.map(place).contains(where: { abs(atan2($0.x - c.position.x, $0.y - c.position.y) - a) * 30 < 2.6 }) { continue } // one behind the other
                let id = ids[Int(random.next() * 4)]
                things.append(random.next() < 0.5 ? .die(id, x, y, turn: random.next(0, 1.5), size: random.next(1.2, 1.8)) : .pawn(id, x, y, height: random.next(2.4, 3.2)))
            }
            let taps = c.corners.map { Vec2($0.x + random.next(-3, 3), $0.y + random.next(-3, 3)) }
            let pose = elsewhere(c.pose, turn: random.next(0, 6)), empty = render(c, [], light: light, noise: 5, seed: 100 + i)
            let k = c.size.width / 29.7, l = c.size.depth / 21
            let samples: [Thing] = [.die(.rot, 4 * k, 6 * l), .die(.gelb, 11 * k, 12 * l, turn: 0.6), .pawn(.gruen, 18 * k, 7 * l), .pawn(.blau, 25 * k, 13 * l)]
            let lesson = render(c, samples, light: light), image = render(c, things, light: light, noise: 5, seed: i)
            for (exact, corners) in [(false, taps), (true, refineCorners(taps, image: empty, reach: 12))] {
                let fit = try placeSheet(corners: corners, camera: pose, size: nil).get()
                XCTAssertEqual(fit.sheet.size, c.size, "scene \(i)")
                let view = SheetView(sheet: fit.sheet, camera: pose)
                let four = FrameEyes(image: lesson, depth: nil, view: view).look(colors: nil, settings: settings)
                if four.pieces.count != 4 || four.blocked { XCTAssertFalse(exact, "scene \(i): learning"); unclear += 1; continue }
                let known = learn(FrameEyes(image: lesson, depth: nil, view: view)), start = Date()
                let seen = FrameEyes(image: image, depth: nil, view: view).look(colors: known, settings: settings)
                times.append(Date().timeIntervalSince(start) * 1000)
                if seen.blocked { XCTAssertFalse(exact, "scene \(i): blocked"); unclear += 1; continue }
                XCTAssertEqual(colors(seen.pieces), colors(things), "scene \(i)")
                if exact { refined += errors(things, seen.pieces) } else { tapped += errors(things, seen.pieces) }
            }
        }
        for (name, e) in [("tapped corners, off by up to 3 px", tapped), ("the same after refining", refined)] {
            print("position error, \(name): " + String(format: "median %.2f cm, worst %.2f cm of %d pieces", median(e), e.max()!, e.count))
        }
        print(String(format: "unclear with tapped corners: %d of 60 scenes; one look %.1f ms", unclear, median(times)))
        XCTAssertLessThan(median(tapped), 0.3); XCTAssertLessThan(tapped.max()!, 1.2)
        XCTAssertLessThan(median(refined), 0.2); XCTAssertLessThan(refined.max()!, 0.8)
        XCTAssertLessThanOrEqual(unclear, 3)
    }

    /// Pattern and copy seen from different places, as with the phone in the hand
    func testFreeHand() {
        let things: [Thing] = [.die(.rot, 6, 5, turn: 0.4), .pawn(.blau, 15, 14), .die(.gelb, 24, 8), .pawn(.gruen, 12, 9)]
        let from = [lean(), lean(height: 25, dist: 20, side: -12, roll: 12), lean(height: 35, dist: 8, side: 8, roll: 90), lean(height: 45, dist: -7), lean(height: 18, dist: 30, side: 9, roll: 180)]
        let known = learnt(from[0], trueView(from[0]))
        var worst = 0.0
        let all = from.enumerated().map { look($1, things, trueView($1), known, seed: $0).pieces }
        for a in all { for b in all {
            XCTAssertEqual(colors(a), colors(things))
            for c in PieceColor.allCases { if let p = a.first(where: { $0.color == c }), let q = b.first(where: { $0.color == c }) { worst = max(worst, hypot(p.x - q.x, p.y - q.y)) } }
        } }
        print(String(format: "free hand: the same piece seen from two places differs by at most %.2f cm", worst))
        XCTAssertLessThan(worst, 1)
    }

    func testTheFootCounts() {
        let c = lean(), v = trueView(c), known = learnt(c, v)
        for thing in [Thing.die(.rot, 9, 8, turn: 0.4), .pawn(.rot, 9, 8, height: 3.2)] {
            let e = errors([thing], look(c, [thing], v, known).pieces)
            XCTAssertLessThan(e[0], 0.5, "\(thing)")
        }
    }

    func testSteepView() {
        let c = lean(height: 45, dist: -7), v = trueView(c), seen = look(c, four, v, learnt(c, v))
        XCTAssertEqual(colors(seen.pieces), colors(four))
        XCTAssertLessThan(errors(four, seen.pieces).max()!, 1)
    }

    func testEmptySheet() {
        let c = lean(), v = trueView(c), known = learnt(c, v, light: .evening)
        for k in [nil, known] { XCTAssertEqual(look(c, [], v, k, light: .evening, noise: 7), Sight()) }
    }

    /// The table shows at the rim as soon as the sheet lies a few millimetres off. It is no hand and no yellow piece.
    func testSheetAFewMillimetresOff() {
        // On pale wood the strip is close to the threshold and falls into pieces
        for (table, light) in [(wood, Light.day), (Vec3(0.6, 0.42, 0.27), .day), (Vec3(0.62, 0.45, 0.3), .evening)] { for c in [lean(), lean(height: 40, dist: 9, roll: 90)] {
            let known = learnt(c, trueView(c), light: light), image = render(c, [], light: light, noise: 5, table: table)
            for (x, y) in [(0.004, 0.0), (-0.004, 0.004), (0, -0.008), (0, 0.004), (0.008, 0)] {
                var s = trueSheet(.landscape)
                s.origin.x += x; s.origin.z += y
                for k in [nil, known] { XCTAssertEqual(FrameEyes(image: image, depth: nil, view: SheetView(sheet: s, camera: c.pose)).look(colors: k, settings: settings), Sight(), "\(x) \(y) \(table) \(c.roll)") }
            }
        } }
    }

    /// Small dice that stand on the sheet and touch its edge, seen from the hand. Only the foot inside the ignored rim is lost.
    func testSmallDiceAtTheEdge() {
        for (c, light) in [(lean(height: 40, dist: 9, roll: 90), Light.day), (lean(height: 40, dist: 9, side: 4, roll: 90), .evening)] {
            let known = learnt(c, trueView(c), light: light)
            for size in [1.2, 1.5] {
                let near = size / 2 + 0.05, right = 29.7 - near, back = 21 - near
                for (x, y) in [(15, near), (15, back), (near, 10), (right, 10), (near, near), (right, back), (near, back), (right, near)] {
                    let things: [Thing] = [.die(.blau, x, y, size: size)], image = render(c, things, light: light, seed: Int(x * 7 + y))
                    // exactly known, and 3 mm off as after setting the corners by hand
                    for off in [0, 0.003] where size == 1.5 || off == 0 {
                        var s = trueSheet(.landscape)
                        s.origin.x += off; s.origin.z -= off
                        let seen = FrameEyes(image: image, depth: nil, view: SheetView(sheet: s, camera: c.pose)).look(colors: known, settings: settings)
                        XCTAssertEqual(colors(seen.pieces), ["blau"], "\(size) cm at \(x)|\(y), sheet off by \(off), \(light)")
                        XCTAssertFalse(seen.blocked)
                        XCTAssertLessThan(errors(things, seen.pieces)[0], 0.9, "\(size) cm at \(x)|\(y)")
                    }
                }
            }
        }
    }

    func testRestingHand() {
        let c = lean(), v = trueView(c)
        for light in [Light.day, .evening] {
            let known = learnt(c, v, light: light)
            for (x, y) in [(8.0, 3.0), (22, 12), (15, -4)] { XCTAssertTrue(look(c, [.hand(x, y)], v, known, light: light).blocked, "hand at \(x)|\(y)") }
        }
    }

    func testPiecesThatHideEachOther() {
        for roll in [0.0, 90, 180, 270] {
            let c = lean(roll: roll), v = trueView(c), known = learnt(c, v)
            XCTAssertLessThan(look(c, [.die(.rot, 14.85, 8), .die(.rot, 14.85, 9.6)], v, known).pieces.count, 2, "two touching red dice count as one or none")
            let mixed = look(c, [.die(.rot, 14.85, 8), .pawn(.blau, 14.85, 10.5)], v, known).pieces
            XCTAssertEqual(mixed.first { $0.color == .blau }?.covered, true, "roll \(roll)")
            XCTAssertEqual(mixed.first { $0.color == .rot }?.covered, false, "roll \(roll)")
        }
    }

    /// The sensor delivers the same scene in any orientation
    func testTurnedPicturesGiveTheSameResult() {
        let c = lean(side: 4, roll: 3), things: [Thing] = [.die(.rot, 14.85, 8), .pawn(.blau, 15.2, 10.5), .die(.gelb, 5, 15), .pawn(.gruen, 25, 4)]
        var image = render(c, things, light: .evening), lesson = render(c, four, light: .evening), pose = c.pose, other = c.pose
        let first = FrameEyes(image: image, depth: nil, view: SheetView(sheet: trueSheet(.landscape), camera: pose))
        let known = learn(FrameEyes(image: lesson, depth: nil, view: first.view)), want = first.look(colors: known, settings: settings), rest = first.sample()
        XCTAssertEqual(want.pieces.count, 4)
        XCTAssertTrue(want.pieces.contains { $0.covered })
        for turn in 1...3 {
            (image, pose) = turned(image, pose); (lesson, other) = turned(lesson, other)
            let eyes = FrameEyes(image: image, depth: nil, view: SheetView(sheet: trueSheet(.landscape), camera: pose))
            let again = learn(FrameEyes(image: lesson, depth: nil, view: eyes.view))
            for (a, b) in zip(known, again) { XCTAssertEqual(a.hue, b.hue, accuracy: 0.5) }
            let got = eyes.look(colors: again, settings: settings)
            XCTAssertEqual(got.pieces.count, want.pieces.count); XCTAssertEqual(got.odd.count, want.odd.count)
            for (a, b) in zip(want.pieces, got.pieces) {
                XCTAssertEqual(a.color, b.color); XCTAssertEqual(a.covered, b.covered, "turn \(turn)")
                XCTAssertEqual(a.x, b.x, accuracy: 0.03); XCTAssertEqual(a.y, b.y, accuracy: 0.03)
                XCTAssertEqual(a.width, b.width, accuracy: 0.05); XCTAssertEqual(a.height, b.height, accuracy: 0.05)
            }
            XCTAssertEqual(motion(rest, eyes.sample()), 0)
        }
    }

    func testSheetOutOfThePictureIsNotEmpty() {
        let c = lean(), image = render(c, []), away = SheetView(sheet: trueSheet(.landscape), camera: { var p = c.pose; p.transform[12] += 3; return p }())
        let eyes = FrameEyes(image: image, depth: nil, view: away)
        XCTAssertTrue(eyes.look(colors: nil, settings: settings).blocked)
        XCTAssertTrue(eyes.sample().allSatisfy(\.isNaN))
        XCTAssertNil(eyes.drift())
    }

    func testSpeed() {
        let c = lean(height: 20, dist: 18, side: 0), v = trueView(c), known = learnt(c, v) // the sheet fills most of the picture
        let depth = renderDepth(c, four), eyes = FrameEyes(image: render(c, four), depth: depth, view: v)
        func time(_ body: () -> Void) -> Double { median((0..<15).map { _ in let t = Date(); body(); return Date().timeIntervalSince(t) * 1000 }) }
        let look = time { _ = eyes.look(colors: known, settings: settings) }, sample = time { _ = eyes.sample() }, drift = time { _ = eyes.drift() }
        print(String(format: "960 x 720 on this computer: look %.1f ms, sample %.1f ms, drift %.1f ms", look, sample, drift))
        XCTAssertLessThan(look, 40)
    }
}
