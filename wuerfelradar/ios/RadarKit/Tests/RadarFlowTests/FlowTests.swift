import Foundation
import XCTest
import RadarGame
import RadarScene
import RadarTypes
import RadarVision

/// Whole rounds, from the pixels to the tones
final class FlowTests: XCTestCase {
    /// The phone stands on its long side and leans against something
    static let leaning = SceneCamera(height: 16, dist: 24, side: 2, f: 0.74, width: 960, tall: 720, aim: 0.42)

    let pattern: [Thing] = [.die(.rot, 7, 6, turn: 0.4), .pawn(.blau, 14, 15), .die(.gelb, 23, 8, turn: 0.2)]
    let good: [Thing] = [.die(.rot, 7.8, 6.7), .pawn(.blau, 13.2, 13.9), .die(.gelb, 23.6, 9, turn: 0.9)]

    private func assertWon(_ table: Table, _ score: Score?, file: StaticString = #filePath, line: UInt = #line) {
        XCTAssertEqual(table.game.verdict?.won, true, table.game.hint, file: file, line: line)
        XCTAssertEqual(table.game.verdict?.items.map(\.color), [.rot, .blau, .gelb], file: file, line: line)
        XCTAssertEqual(score?.sounds.filter { $0.piece != nil }.map(\.kind), [.hit, .hit, .hit], file: file, line: line)
        XCTAssertFalse(scores(table.effects).contains(.unclear), "the app was unsure on the way", file: file, line: line)
        XCTAssertEqual(table.game.phase, .pattern, file: file, line: line)
    }

    private func assertStored(_ table: Table, _ things: [Thing], within cm: Double, file: StaticString = #filePath, line: UInt = #line) {
        assertPlaces(table.game.pattern?.compactMap { p in p.color.map { ($0, Vec2(p.x, p.y)) } } ?? [], things, within: cm, file: file, line: line)
    }

    func testLeaningRound() {
        let table = Table { _ in Self.leaning }
        table.reachRebuild(pattern)
        assertStored(table, pattern, within: 0.5)
        XCTAssertEqual(table.words, ["Gemerkt: ein rotes, ein gelbes, ein blaues."])
        table.change(good)
        assertWon(table, table.check())
        assertPlaces(table.game.verdict?.items.map { ($0.color, Vec2($0.x, $0.y)) } ?? [], good, within: 0.5)
    }

    func testEveningRound() {
        let table = Table { _ in SceneCamera(height: 20, dist: 22, side: -3, f: 0.74, width: 960, tall: 720, aim: 0.42) }
        table.light = .evening
        table.reachRebuild(pattern)
        assertStored(table, pattern, within: 0.6)
        table.change(good)
        assertWon(table, table.check())
    }

    /// Somebody holds the phone upright, so the sensor lies on its side. It trembles all the time, and between
    /// pattern and copy it wanders to another place.
    func testRoundInTheHand() {
        let table = Table { t in
            let slow = t * 1.3, place = 0.5 + 0.5 * sin(t / 9)
            var c = SceneCamera(height: 38 + 5 * place + 0.15 * sin(slow * 2.1), dist: 14 - 6 * place + 0.15 * cos(slow * 1.7), side: -4 + 8 * place + 0.15 * sin(slow),
                               roll: 90 + 3 * place + 0.4 * sin(slow * 1.4), f: 0.74, width: 960, tall: 720, aim: 0.45 + 0.01 * sin(slow * 1.2))
            // as ARKit reports real lenses, and moving with the focus
            c.shift = Vec2(11 + 2 * sin(slow), -8); c.fyByFx = 1.008
            return c
        }
        table.reachRebuild(pattern)
        assertStored(table, pattern, within: 0.6)
        let before = table.camera(table.now).position
        table.change(good)
        assertWon(table, table.check())
        let after = table.camera(table.now).position
        XCTAssertGreaterThan(hypot(hypot(after.x - before.x, after.y - before.y), after.z - before.z), 0.3, "the phone should have moved")
        assertPlaces(table.game.verdict?.items.map { ($0.color, Vec2($0.x, $0.y)) } ?? [], good, within: 0.6)
    }

    func testRestingHandIsUnclear() {
        for lidar in [true, false] {
            let table = Table { _ in Self.leaning }
            table.lidar = lidar
            // while storing the pattern
            table.reachPattern()
            table.things = pattern + [.hand(16, 3)]
            table.run(0.5)
            _ = table.game.tap(now: table.now)
            XCTAssertEqual(scores(table.run(1.6)), [.unclear], "lidar \(lidar)")
            XCTAssertNil(table.game.pattern)
            XCTAssertEqual(table.game.phase, .pattern)
            // the hand goes away, the same pattern is stored
            table.things = pattern
            table.run(0.5)
            _ = table.game.tap(now: table.now)
            table.wait(.pattern)
            assertStored(table, pattern, within: 0.5)
            table.change([])
            table.wait(.clearing)
            // while the copy is checked: no judgement, one neutral tone
            table.things = good + [.hand(16, 3)]
            XCTAssertEqual(scores(table.run(6)), [.unclear], "lidar \(lidar)")
            XCTAssertEqual(table.game.checks, 0)
            XCTAssertNil(table.game.verdict)
            table.things = good
            assertWonAfterHand(table, table.check())
        }
    }

    private func assertWonAfterHand(_ table: Table, _ score: Score?) {
        XCTAssertEqual(table.game.verdict?.won, true, table.game.hint)
        XCTAssertEqual(score?.sounds.filter { $0.piece != nil }.map(\.kind), [.hit, .hit, .hit])
    }

    func testWrongCopyGetsTheRightDistances() {
        let table = Table { _ in Self.leaning }
        table.reachRebuild(pattern)
        let wrong: [Thing] = [.die(.rot, 7.6, 6.5), .pawn(.blau, 14.6, 5.5), .die(.gelb, 17, 8.4, turn: 0.7)]
        table.change(wrong)
        guard let score = table.check(), let verdict = table.game.verdict else { return XCTFail("no judgement") }
        XCTAssertFalse(verdict.won)
        XCTAssertEqual(verdict.missing, [])
        XCTAssertEqual(verdict.items.map(\.color), [.rot, .blau, .gelb], "from left to right")
        XCTAssertEqual(verdict.items.map(\.hit), [true, false, false])
        for (item, (a, b)) in zip(verdict.items, zip(pattern, wrong)) {
            let p = place(a)!.at, q = place(b)!.at
            XCTAssertEqual(item.distance ?? .infinity, hypot(p.x - q.x, p.y - q.y), accuracy: 0.4, "\(item.color)")
        }
        // The nearer piece beeps faster
        let beeps = (0..<3).map { i in score.sounds.filter { $0.piece == i && $0.kind == .beep }.count }
        XCTAssertEqual(beeps[0], 0)
        XCTAssertGreaterThan(beeps[1], 1)
        XCTAssertGreaterThan(beeps[2], beeps[1])
        XCTAssertEqual(table.game.phase, .rebuild)

        // One of them in another colour: too much of the one, too little of the other
        table.change([.die(.rot, 7, 6), .pawn(.gruen, 14, 14), .die(.gelb, 23, 8)])
        let second = table.check()
        XCTAssertEqual(table.game.verdict?.missing, [.blau])
        XCTAssertEqual(second?.sounds.compactMap { $0.piece == 1 ? $0.kind : nil }, [.buzz])

        // Corrected, the same round can still be won
        table.change(good)
        _ = table.check()
        XCTAssertEqual(table.game.verdict?.won, true)
    }

    /// The sheet slips while the copy is built. Its colours do not give it away on a grey table. The copy is right on the
    /// paper, but nobody can tell: a neutral tone, no judgement.
    func testSlippedSheetIsNotJudged() {
        for (x, y) in [(1.5, 0.0), (3, 0), (0, -3), (4.5, 0), (3.2, 3.2)] {
            let table = Table { _ in Self.leaning }
            table.table = Vec3(0.3, 0.3, 0.3)
            table.reachRebuild(pattern)
            table.push(x, y)
            table.change(pattern)
            XCTAssertEqual(scores(table.run(6)), [.unclear], "\(x)|\(y)")
            XCTAssertNil(table.game.verdict)
            XCTAssertTrue(table.game.hint.contains("verrutscht"), table.game.hint)
        }
    }

    /// The hand that clears the sheet pushes it. Empty or not, the app says why it does not go on.
    func testSheetPushedWhileClearing() {
        for (paint, x) in [(wood, 1.5), (Vec3(0.3, 0.3, 0.3), 1.5), (Vec3(0.3, 0.3, 0.3), 4)] {
            let table = Table { _ in Self.leaning }
            table.table = paint
            table.reachPattern()
            table.change(pattern)
            table.run(0.4)
            _ = table.game.tap(now: table.now)
            table.wait(.pattern)
            table.push(x, 0)
            table.change([])
            XCTAssertEqual(scores(table.run(7)), [.unclear], "\(x)")
            XCTAssertEqual(table.game.phase, .clearing)
            XCTAssertTrue(table.game.hint.contains("verrutscht") && table.game.hint.contains("Ecken neu"), table.game.hint)
        }
    }

    /// The sheet slips out of the picture: no judgement about what cannot be seen
    func testSheetLeavingThePictureIsNotJudged() {
        let table = Table { _ in Self.leaning }
        table.reachRebuild(pattern)
        table.things = good
        table.camera = { _ in SceneCamera(height: 16, dist: 24, side: 2, f: 1.1, width: 960, tall: 720, aim: 0.42) }
        XCTAssertEqual(scores(table.run(6)), [.unclear])
        XCTAssertEqual(table.game.checks, 0)
        table.camera = { _ in Self.leaning }
        _ = table.check()
        XCTAssertEqual(table.game.verdict?.won, true)
    }
}
