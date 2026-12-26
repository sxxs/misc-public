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

    /// One piece after the other is corrected. The others are measured anew each time, and stay silent.
    func testOnlyTheMovedPieceSounds() {
        for hand in [false, true] {
            // Leaning, or held by somebody whose hand wanders
            let table = Table { t in
                hand ? SceneCamera(height: 34 + 2 * sin(t / 5), dist: 16 + 2 * cos(t / 4), side: 3 * sin(t / 6), f: 0.74, width: 960, tall: 720, aim: 0.45) : Self.leaning
            }
            table.reachRebuild(pattern)
            var copy: [Thing] = [.die(.rot, 7.4, 15), .pawn(.blau, 13.6, 5), .die(.gelb, 15, 8, turn: 0.7)]
            table.change(copy)
            XCTAssertEqual(Set(table.check()?.sounds.compactMap(\.piece) ?? []), [0, 1, 2])
            let steps: [(Int, Thing, PieceColor, [Sound.Kind])] = [
                (0, .die(.rot, 7.4, 12), .rot, [.trend, .trend]), (2, .die(.gelb, 12.5, 6.8, turn: 0.2), .gelb, [.trend, .trend]),
                (1, .pawn(.blau, 13.6, 14), .blau, [.hit]), (2, .die(.gelb, 22, 9), .gelb, [.hit])]
            for (i, thing, color, end) in steps {
                copy[i] = thing
                table.change(copy)
                let score = table.check(), items = table.game.verdict?.items ?? []
                XCTAssertEqual(items.filter(\.moved).map(\.color), [color], "hand \(hand)")
                XCTAssertEqual(score.map { Array($0.sounds.suffix(end.count)).map(\.kind) }, end)
                XCTAssertLessThan(score?.total ?? 9, 1.5)
            }
            table.change(good)
            let last = table.check()
            XCTAssertEqual(table.game.verdict?.won, true)
            XCTAssertEqual(last?.sounds.compactMap(\.piece), [0, 1, 2], "a won round sounds completely")
        }
    }

    // MARK: The bare table

    private func bareTable() -> Table {
        let table = Table { _ in SceneCamera(height: 24, dist: 20, side: 2, f: 0.74, width: 960, tall: 720, aim: 0.42) }
        table.board = Board()
        table.marks = [.pawn(.rot, 0, 0), .pawn(.gelb, 29, 1), .pawn(.gruen, 28, 20), .pawn(.blau, 1, 21)]
        table.placeMarks()
        return table
    }

    /// Four marks give the field and the colours. One of them is pushed away in the middle of the round: nobody has to care.
    func testRoundOnTheBareTable() {
        let table = bareTable()
        table.wait(.empty)
        XCTAssertEqual(table.game.phase, .pattern, "nobody has to teach the colours")
        XCTAssertTrue(table.game.task.hasPrefix("Vorschlag: 2 Teile."))
        let pattern: [Thing] = [.die(.rot, 8, 7, turn: 0.4), .pawn(.gruen, 20, 12)]
        table.change(pattern)
        table.run(0.4)
        _ = table.game.tap(now: table.now)
        table.wait(.pattern)
        XCTAssertEqual(table.words, ["Gemerkt: ein rotes, ein grünes."])
        table.change([])
        table.wait(.clearing)
        table.change([.die(.rot, 8.6, 7.5), .pawn(.gruen, 11, 13)])
        XCTAssertEqual(table.check()?.sounds.filter { $0.kind == .hit }.map(\.frequency), [ColorInfo.of(.rot).frequency])
        XCTAssertEqual(table.game.verdict?.items.first { $0.color == .gruen }?.distance ?? 0, 9.05, accuracy: 0.6)
        table.marks[1] = .pawn(.gelb, 32, 0)
        table.change([.die(.rot, 8.6, 7.5), .pawn(.gruen, 14.5, 13)])
        let score = table.check()
        XCTAssertEqual(table.game.verdict?.items.filter(\.moved).map(\.color), [.gruen])
        XCTAssertEqual(table.game.verdict?.items.first { $0.color == .gruen }?.trend, .warmer)
        XCTAssertLessThan(score?.total ?? 9, 1.5)
        table.change([.die(.rot, 8.6, 7.5), .pawn(.gruen, 19, 12)])
        _ = table.check()
        XCTAssertEqual(table.game.verdict?.won, true, table.game.hint)
        XCTAssertFalse(scores(table.effects).contains(.unclear))
        XCTAssertEqual(table.game.suggested, 3)
    }

    /// All marks lie elsewhere: nobody can tell what the distances mean
    func testAllMarksPushedIsNotJudged() {
        let table = bareTable()
        table.reachRebuild([.die(.rot, 8, 7), .pawn(.gruen, 20, 12)], placed: true)
        table.marks = [.pawn(.rot, 3, 2), .pawn(.gelb, 26, 3), .pawn(.gruen, 25, 18), .pawn(.blau, 3, 17)]
        table.change([.die(.rot, 8, 7), .pawn(.gruen, 20, 12)])
        XCTAssertEqual(scores(table.run(7)), [.unclear])
        XCTAssertNil(table.game.verdict)
        XCTAssertTrue(table.game.asksForSheet && table.game.hint.contains("Hütchen"), table.game.hint)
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
        // A wooden table shows its colour beside the sheet
        let table = Table { _ in Self.leaning }
        table.reachRebuild(pattern)
        table.push(2.5, -2)
        table.change(good)
        XCTAssertEqual(scores(table.run(6)), [.unclear])
        XCTAssertTrue(table.game.asksForSheet && table.game.keepsPattern, table.game.hint)
        XCTAssertNil(table.game.verdict)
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
            XCTAssertTrue(table.game.hint.contains("verrutscht") && table.game.asksForSheet, table.game.hint)
        }
    }

    /// The sheet slips while the copy is built, is set anew, and the same round goes on: the finished copy is judged
    /// without another movement, and so is the next one
    func testSlippedSheetSetAnewKeepsTheRound() {
        let table = Table { _ in Self.leaning }
        table.table = Vec3(0.3, 0.3, 0.3)
        table.reachRebuild(pattern)
        table.push(3, -2)
        table.change(good)
        XCTAssertEqual(scores(table.run(6)), [.unclear])
        XCTAssertTrue(table.game.asksForSheet && table.game.keepsPattern, table.game.hint)
        _ = table.game.forgetSheet(now: table.now)
        table.placeSheet(like: table.sheet)
        XCTAssertEqual(table.game.phase, .rebuild)
        XCTAssertEqual(table.check()?.sounds.filter { $0.piece != nil }.map(\.kind), [.hit, .hit, .hit])
        XCTAssertEqual(table.game.verdict?.won, true, table.game.hint)
        XCTAssertEqual(table.game.round, 1)
        assertPlaces(table.game.verdict?.items.map { ($0.color, Vec2($0.x, $0.y)) } ?? [], good, within: 0.5)
    }

    /// The sheet is set anew in the middle of a round and pushed again before the copy lies there: places on it mean nothing
    func testSlipRightAfterSettingAnewIsNotJudged() {
        for (x, y) in [(3.2, 3.2), (2.8, 0), (1.8, 0), (0, -3)] {
            let table = Table { _ in Self.leaning }
            table.table = Vec3(0.3, 0.3, 0.3)
            table.reachRebuild(pattern)
            _ = table.game.forgetSheet(now: table.now)
            table.placeSheet(like: table.sheet)
            table.run(0.7)
            table.push(x, y)
            table.change(pattern)
            XCTAssertEqual(scores(table.run(6)), [.unclear], "\(x)|\(y)")
            XCTAssertNil(table.game.verdict)
            XCTAssertTrue(table.game.asksForSheet && table.game.keepsPattern, table.game.hint)
            // Set once more, the round can still be won
            _ = table.game.forgetSheet(now: table.now)
            table.placeSheet(like: table.sheet)
            _ = table.check()
            XCTAssertEqual(table.game.verdict?.won, true, table.game.hint)
        }
    }

    /// The corners were set in a frozen picture, and the sheet was pushed before they were confirmed
    func testSheetPushedBeforeTheCornersAreConfirmed() {
        for x in [1.8, 4] {
            let table = Table { _ in Self.leaning }
            table.table = Vec3(0.3, 0.3, 0.3)
            table.reachRebuild(pattern)
            _ = table.game.forgetSheet(now: table.now)
            table.placeSheet(like: table.sheet)
            table.push(x, 0)
            table.change(pattern)
            XCTAssertEqual(scores(table.run(6)), [.unclear], "\(x)")
            XCTAssertNil(table.game.verdict)
        }
    }

    /// Seen from the far side the other long edge is the nearest one. The pattern must not turn round with it.
    func testFrontEdgeStaysWhereItWas() {
        for camera in [SceneCamera(height: 25, dist: 20, f: 0.74, width: 960, tall: 720, aim: 0.42), Self.leaning] {
            let near = Table.pose(camera), corners = camera.corners
            guard case .success(let first) = placeSheet(corners: corners, camera: near, size: nil) else { return XCTFail("no sheet") }
            // The same picture taken by somebody who has walked round the table, or a quarter of the way round it
            for quarter in 1...3 {
                var old = first.sheet
                for _ in 0..<quarter { old = quarterTurned(old) }
                let kept = first.sheet.facing(like: old)
                XCTAssertEqual(kept.size, old.size, "\(quarter)")
                for (x, y) in [(0.0, 0.0), (5, 3), (17, 14)] {
                    let p = SheetView(sheet: old, camera: near).toImage(x, y)!, q = SheetView(sheet: kept, camera: near).toImage(x, y)!
                    XCTAssertEqual(hypot(p.x - q.x, p.y - q.y), 0, accuracy: 1e-6, "\(quarter): \(x)|\(y)")
                }
            }
            XCTAssertEqual(first.sheet.facing(like: first.sheet), first.sheet)
            // Somebody says that the front edge is the one opposite: every place is mirrored through the middle
            let round = first.sheet.turned(2), s = first.sheet.size
            XCTAssertEqual(round.size, s)
            let p = SheetView(sheet: first.sheet, camera: near).toImage(5, 3)!, q = SheetView(sheet: round, camera: near).toImage(s.width - 5, s.depth - 3)!
            XCTAssertEqual(hypot(p.x - q.x, p.y - q.y), 0, accuracy: 1e-6)
        }
    }

    /// The front edge becomes the one that was on the right, the sheet stays where it lies
    private func quarterTurned(_ s: Sheet) -> Sheet {
        let w = s.size.width / 100
        return Sheet(size: SheetSize(width: s.size.depth, depth: s.size.width),
                     origin: Vec3(s.origin.x + w * s.right.x, s.origin.y + w * s.right.y, s.origin.z + w * s.right.z),
                     right: s.back, back: Vec3(-s.right.x, -s.right.y, -s.right.z), up: s.up)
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
