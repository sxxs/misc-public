import XCTest
import RadarTypes
@testable import RadarGame

/// A sheet with things on it, without any camera
final class FakeEyes: Eyes {
    var pieces: [Piece] = []
    /// Place of a hand, nil if there is none
    var hand: Vec2?
    /// Something large and coloured, as the table beside the sheet
    var strange = false
    var edge: Double? = 0.1
    /// Pieces that only every second look finds
    var flicker = false
    private(set) var looks = 0

    func sample() -> [Float] {
        (0..<21).flatMap { y in
            (0..<30).map { x -> Float in
                func near(_ p: Vec2, _ r: Double) -> Bool { hypot(p.x - Double(x), p.y - Double(y)) < r }
                if let hand, near(hand, 5) { return 0.7 }
                return pieces.contains { near(Vec2($0.x, $0.y), 1) } ? 0.4 : 1
            }
        }
    }

    func look(colors: [LearnedColor]?, settings: Settings) -> Sight {
        looks += 1
        let seen = pieces.map { p -> Piece in
            var q = p
            if colors == nil { q.color = nil }
            return q
        }
        return Sight(pieces: flicker && looks % 2 == 0 ? Array(seen.dropLast()) : seen, odd: strange ? [P(.gelb, 28, 1)] : [], raised: hand != nil)
    }

    func drift() -> Double? { edge }
}

final class GameTests: XCTestCase {
    var game = Game(settings: Settings())
    var eyes = FakeEyes()
    var now = 100.0
    var trouble: String?
    var always = false
    let dt = 0.08

    override func setUp() {
        game = Game(settings: Settings()); eyes = FakeEyes(); now = 100; trouble = nil; always = false
    }

    let four = zip(PieceColor.allCases, [(5.0, 6.0), (12, 12), (19, 7), (25, 14)]).map { c, p in
        Piece(color: c, x: p.0, y: p.1, hue: ColorInfo.of(c).hue + 4, saturation: 0.7)
    }

    @discardableResult
    func run(_ seconds: Double) -> [Effect] {
        var out: [Effect] = []
        let end = now + seconds
        while now < end {
            now += dt
            out += game.step(now: now, eyes: eyes, trackingTrouble: trouble, always: always)
        }
        return out
    }

    /// A hand reaches in, then the new things lie there
    @discardableResult
    func change(_ pieces: [Piece]) -> [Effect] {
        var out: [Effect] = []
        for i in 0..<5 { eyes.hand = Vec2(10 + Double(i) * 2, 6); out += run(dt) }
        eyes.pieces = pieces
        eyes.hand = nil
        return out
    }

    func scores(_ e: [Effect]) -> [Score] { e.compactMap { if case .play(let s) = $0 { s } else { nil } } }
    func spoken(_ e: [Effect]) -> [String] { e.compactMap { if case .speak(let s) = $0 { s } else { nil } } }
    func logs(_ e: [Effect]) -> [String] { e.compactMap { if case .log(let s) = $0 { s } else { nil } } }
    func holds(_ e: [Effect]) -> [Bool] { e.compactMap { if case .holdLook(let h) = $0 { h } else { nil } } }

    func reachPattern() {
        _ = game.sheetPlaced(now: now, size: .landscape)
        run(1.5)
        change(four)
        run(1.5)
        XCTAssertEqual(game.phase, .pattern)
    }

    func reachRebuild(_ pattern: [Piece]) {
        if game.phase != .pattern { reachPattern() }
        change(pattern)
        run(0.5)
        _ = game.tap(now: now)
        run(1.5)
        XCTAssertEqual(game.phase, .clearing)
        change([])
        run(1.5)
        XCTAssertEqual(game.phase, .rebuild)
    }

    let pattern = [P(.rot, 6, 6), P(.rot, 21, 13), P(.gelb, 13, 9)]

    func testWholeFlow() {
        XCTAssertEqual(game.phase, .corners)
        XCTAssertEqual(run(1), [])
        XCTAssertEqual(game.sheetPlaced(now: now, size: .landscape), [.holdLook(false)])
        XCTAssertEqual(game.phase, .empty)
        XCTAssertTrue(logs(run(1.5)).contains { $0.hasPrefix("Blatt leer. Blattkante 0,1 cm") })
        XCTAssertEqual(game.phase, .colors)

        change(four)
        var e = run(1.5)
        XCTAssertEqual(scores(e), [.tick])
        XCTAssertEqual(holds(e), [true])
        XCTAssertEqual(game.learned?.map(\.color), PieceColor.allCases)
        XCTAssertEqual(game.phase, .pattern)
        XCTAssertTrue(game.note.hasPrefix("Farben gelernt."))

        change(pattern)
        let before = eyes.looks
        XCTAssertEqual(run(2.5), [], "nothing is stored without a tap")
        XCTAssertEqual(eyes.looks, before, "and nothing is computed")
        XCTAssertTrue(game.canTap)
        XCTAssertEqual(game.tap(now: now), [])
        XCTAssertTrue(game.wantsStore)
        XCTAssertFalse(game.canTap)
        XCTAssertEqual(game.title, "Moment …")
        XCTAssertEqual(run(0.6), [], "the tap restarts the rest time")
        e = run(1)
        XCTAssertEqual(spoken(e), ["Gemerkt: zwei rote, ein gelbes."])
        XCTAssertEqual(game.phase, .clearing)
        XCTAssertEqual(game.round, 1)

        change([])
        XCTAssertEqual(scores(run(1.5)), [.tick])
        XCTAssertEqual(game.phase, .rebuild)
        XCTAssertEqual(game.title, "Nachbauen")
        XCTAssertEqual(game.hint, "3 Teile, dann Hand weg.")

        // two of three pieces are no answer, and the sheet has to rest for longer than when storing
        change(Array(pattern.prefix(2)))
        XCTAssertEqual(run(2.5), [])
        change([pattern[0], P(.rot, 21, 4), pattern[2]])
        XCTAssertEqual(run(1.4), [])
        e = run(0.4)
        XCTAssertEqual(game.verdict?.items.map(\.hit), [true, true, false])
        XCTAssertEqual(game.verdict!.items[2].distance!, 9, accuracy: 1e-9)
        XCTAssertEqual(scores(e), [score(game.verdict!, game.settings)])
        XCTAssertEqual(game.note, "Rot 0,0 cm Treffer, gelb 0,0 cm Treffer, rot 9,0 cm.")
        XCTAssertEqual(game.phase, .rebuild)
        XCTAssertEqual(run(8), [], "one check per change")

        change([P(.rot, 7, 6), P(.rot, 21, 12), pattern[2]])
        e = run(2)
        XCTAssertEqual(game.verdict?.won, true)
        XCTAssertEqual(scores(e).count, 1)
        XCTAssertEqual(game.checks, 2)
        XCTAssertEqual(game.phase, .pattern)
        XCTAssertTrue(game.note.hasPrefix("Alles richtig!"))
    }

    func testSameColourTwiceMayBeSwapped() {
        reachRebuild([P(.blau, 5, 5), P(.blau, 20, 15)])
        change([P(.blau, 20.5, 15), P(.blau, 5.5, 5)])
        run(2)
        XCTAssertEqual(game.verdict?.won, true)
    }

    func testWrongColourHums() {
        reachRebuild([P(.blau, 8, 8), P(.gruen, 20, 8)])
        change([P(.blau, 8, 8), P(.rot, 20, 8)])
        let e = run(2)
        XCTAssertEqual(scores(e)[0].sounds.map(\.kind), [.hit, .buzz])
        XCTAssertEqual(game.verdict?.missing, [.gruen])
        XCTAssertEqual(game.note, "Blau 0,0 cm Treffer, rot zu viel, grün fehlt.")
    }

    func testWrongNumberIsUnclearOnceAndNeverAVerdict() {
        for found in [Array(pattern.prefix(2)), pattern + [P(.blau, 2, 18)]] {
            setUp()
            reachRebuild(pattern)
            change(found)
            let e = run(12)
            XCTAssertEqual(scores(e), [.unclear])
            XCTAssertNil(game.verdict)
            XCTAssertEqual(game.note, "Ich sehe \(found.count) Teile statt 3. Berühren oder verdecken sich zwei?")
            // the next movement clears the message, the right copy is judged
            change(pattern)
            run(0.2)
            XCTAssertEqual(game.note, "")
            run(2)
            XCTAssertEqual(game.verdict?.won, true)
        }
    }

    /// Marks pushed into the field look like pieces. Then the number is not what is wrong.
    func testWrongNumberBecauseTheMarksWerePushed() {
        _ = placeTable()
        run(1.5)
        reachRebuild(pattern)
        eyes.edge = 5
        change(pattern + [P(.gelb, 28, 2)])
        XCTAssertEqual(scores(run(8)), [.unclear])
        XCTAssertTrue(game.asksForSheet && game.hint.contains("Hütchen"), game.hint)
    }

    func testEmptySheetWaitsInSilence() {
        reachRebuild(pattern)
        XCTAssertEqual(run(20), [])
    }

    func testHandLyingStill() {
        reachRebuild(pattern)
        change(pattern)
        eyes.hand = Vec2(26, 2)
        let e = run(12)
        XCTAssertEqual(scores(e), [.unclear])
        XCTAssertNil(game.verdict, "no judgement under a hand")
        XCTAssertTrue(logs(e)[0].contains("5 laut LiDAR eine Hand"))
        eyes.hand = nil
        run(2)
        XCTAssertEqual(game.verdict?.won, true)
    }

    func testHandWhileStoring() {
        reachPattern()
        change(pattern)
        eyes.hand = Vec2(26, 2)
        run(0.5)
        _ = game.tap(now: now)
        XCTAssertEqual(scores(run(3)), [.unclear])
        XCTAssertNil(game.pattern)
        XCTAssertFalse(game.wantsStore, "the player has to tap again")
        XCTAssertEqual(game.phase, .pattern)
    }

    func testNothingToStore() {
        reachPattern()
        change([])
        run(0.5)
        _ = game.tap(now: now)
        XCTAssertEqual(scores(run(2)), [.unclear])
        XCTAssertTrue(game.note.hasPrefix("Ich sehe kein Teil."))
    }

    func testChangingResultsAreUnclear() {
        reachPattern()
        change(pattern)
        eyes.flicker = true
        game.settings.frames = 4 // two against two
        run(0.5)
        _ = game.tap(now: now)
        let e = run(2)
        XCTAssertEqual(scores(e), [.unclear])
        XCTAssertEqual(logs(e), ["unklar: Die Erkennung schwankt."])
        XCTAssertNil(game.pattern)
    }

    func testMovementKeepsTheAppWaiting() {
        reachRebuild(pattern)
        eyes.pieces = pattern
        for i in 0..<100 { eyes.hand = Vec2(Double(i % 2) * 6 + 5, 5); XCTAssertEqual(run(dt), []) }
        XCTAssertGreaterThan(game.motion, 1)
        XCTAssertFalse(game.measuring)
    }

    func testTrackingTroubleInTheMiddleOfACheck() {
        reachRebuild(pattern)
        change(pattern)
        XCTAssertEqual(run(1.3), [])
        XCTAssertTrue(game.measuring)
        trouble = "Beweg das iPhone langsamer."
        XCTAssertEqual(logs(run(0.3)), ["Lage unsicher: Beweg das iPhone langsamer."])
        XCTAssertFalse(game.measuring)
        XCTAssertNil(game.verdict)
        XCTAssertEqual(game.note, "Beweg das iPhone langsamer.")
        XCTAssertEqual(game.hint, "Beweg das iPhone langsamer.")
        trouble = nil
        XCTAssertEqual(scores(run(1.4)), [], "the rest starts anew")
        XCTAssertEqual(game.note, "")
        XCTAssertEqual(scores(run(0.4)).count, 1)
        XCTAssertEqual(game.verdict?.won, true)
    }

    func testTroubleAfterAVerdictDoesNotRepeatIt() {
        reachRebuild(pattern)
        change([pattern[0], P(.rot, 21, 4), pattern[2]])
        run(8)
        XCTAssertEqual(game.checks, 1)
        let note = game.note
        trouble = "Zu dunkel."
        XCTAssertEqual(scores(run(6)), [])
        trouble = nil
        XCTAssertEqual(scores(run(6)), [])
        XCTAssertEqual(game.checks, 1)
        XCTAssertEqual(game.note, note, "the old message is back")
    }

    func testLastingTroubleIsHeard() {
        reachPattern()
        change(pattern)
        run(0.5)
        trouble = "Zu dunkel."
        run(10)
        _ = game.tap(now: now)
        XCTAssertEqual(scores(run(3.8)), [], "time counts from the tap")
        XCTAssertEqual(scores(run(10)), [.unclear])
        XCTAssertFalse(game.wantsStore)
        trouble = nil
        XCTAssertEqual(scores(run(5)), [])
        XCTAssertNil(game.pattern)
        XCTAssertTrue(game.note.hasPrefix("Ich habe nichts gemerkt."))
    }

    func testTapWhileSoundIsPlaying() {
        reachRebuild(pattern)
        change(pattern)
        let start = now
        let total = scores(run(1.8))[0].total
        XCTAssertEqual(game.phase, .pattern)
        XCTAssertFalse(game.canTap)
        _ = game.tap(now: now)
        XCTAssertFalse(game.wantsStore)
        run(total + 0.2)
        XCTAssertGreaterThan(now, start + total)
        XCTAssertTrue(game.canTap)
        _ = game.tap(now: now)
        XCTAssertTrue(game.wantsStore)
    }

    func testNothingIsMeasuredWhileSoundIsPlaying() {
        reachRebuild(pattern)
        change([pattern[0], P(.rot, 21, 4), pattern[2]])
        let total = scores(run(1.8))[0].total
        // corrected at once, while the app still plays
        change(pattern)
        always = true
        let looks = eyes.looks
        XCTAssertEqual(scores(run(total - 1.2)), [])
        XCTAssertGreaterThan(eyes.looks, looks, "the diagnosis goes on")
        XCTAssertFalse(game.measuring)
        XCTAssertEqual(scores(run(2)).count, 1)
        XCTAssertEqual(game.verdict?.won, true)
    }

    func testTapAgainWhenTheWrongThingWasStored() {
        reachPattern()
        change(Array(pattern.prefix(2)))
        run(0.5)
        _ = game.tap(now: now)
        run(1.5)
        XCTAssertEqual(game.pattern?.count, 2)
        change(pattern)
        run(0.5)
        _ = game.tap(now: now)
        XCTAssertEqual(game.phase, .pattern)
        run(1.5)
        XCTAssertEqual(game.pattern?.count, 3)
        XCTAssertEqual(game.phase, .clearing)
        XCTAssertEqual(game.round, 2)
    }

    func testDriftIsComparedAndLogged() {
        reachPattern()
        var tall = pattern
        tall[0].measuredHeight = 1.42
        change(tall)
        eyes.edge = 0.3
        run(0.5)
        _ = game.tap(now: now)
        let stored = logs(run(1.5)).joined()
        XCTAssertTrue(stored.contains("rot (6,0|6,0) Höhe 1,4 cm, rot (21,0|13,0), gelb (13,0|9,0). Blattkante 0,3 cm neben dem Soll"), stored)
        XCTAssertFalse(game.note.contains("verrutscht"))
        change([])
        run(1.5)
        let wrong = [pattern[0], P(.rot, 21, 4), pattern[2]]
        change(wrong)
        eyes.edge = 1.2
        var checked = logs(run(2)).joined()
        XCTAssertTrue(checked.contains("Blattkante 1,2 cm neben dem Soll, beim Merken 0,3 cm"), checked)
        XCTAssertFalse(game.note.contains("verrutscht"), "0.9 cm are not enough")
        run(6)
        change([pattern[0], P(.rot, 21, 6), pattern[2]])
        eyes.edge = nil
        checked = logs(run(2)).joined()
        XCTAssertTrue(checked.contains("Blattkante nicht prüfbar"), checked)
        XCTAssertFalse(game.note.contains("verrutscht"))
    }

    /// Infinite means: looked, but no edge of the paper near its place
    func testNoVerdictWhenTheSheetHasSlipped() {
        for edge in [1.5, .infinity] {
            setUp()
            reachRebuild(pattern)
            change(pattern)
            eyes.edge = edge
            XCTAssertEqual(scores(run(3.5)), [], "perhaps only this picture is bad")
            let e = run(8)
            XCTAssertEqual(scores(e), [.unclear])
            XCTAssertNil(game.verdict)
            XCTAssertEqual(game.checks, 0)
            XCTAssertEqual(game.hint, "Das Blatt oder das iPhone ist verrutscht. Richte das Blatt neu aus.")
            XCTAssertTrue(game.asksForSheet && game.keepsPattern)
            XCTAssertTrue(logs(e).joined().contains("beim Merken 0,1 cm"), logs(e).joined())
            // The edge is back in its place: the copy is judged without another movement
            eyes.edge = 0.2
            run(1)
            XCTAssertEqual(game.verdict?.won, true)
        }
    }

    func testTableWithoutContrastIsNoSlip() {
        eyes.edge = .infinity
        reachRebuild(pattern)
        XCTAssertFalse(game.note.contains("verrutscht"))
        change(pattern)
        let e = run(2)
        XCTAssertEqual(game.verdict?.won, true)
        XCTAssertTrue(logs(e).joined().contains("Blattkante nicht gefunden, beim Merken nicht gefunden"), logs(e).joined())
    }

    func testAPieceForgottenWhileClearingIsHeard() {
        reachPattern()
        change(pattern)
        run(0.5)
        _ = game.tap(now: now)
        run(1.5)
        XCTAssertEqual(game.phase, .clearing)
        XCTAssertEqual(run(20), [], "the pattern may lie there as long as they like")
        change([pattern[1]])
        XCTAssertEqual(run(3.5), [])
        XCTAssertEqual(scores(run(20)), [.unclear])
        XCTAssertEqual(game.hint, "Ich sehe noch 1 Teil.")
        change([])
        XCTAssertEqual(scores(run(1.5)), [.tick])
        XCTAssertEqual(game.phase, .rebuild)
    }

    func testSomethingOddWhileClearingIsHeard() {
        reachPattern()
        change(pattern)
        run(0.5)
        _ = game.tap(now: now)
        run(1.5)
        change([])
        eyes.hand = Vec2(26, 2)
        XCTAssertEqual(scores(run(12)), [.unclear])
        XCTAssertEqual(game.phase, .clearing)
        XCTAssertTrue(game.hint.contains("Hand") && !game.asksForSheet, game.hint)
        eyes.hand = nil
        run(1.5)
        XCTAssertEqual(game.phase, .rebuild)
    }

    /// Who taps gets an answer, also when the sheet never rests or the trouble comes and goes
    func testTheTapIsAlwaysAnswered() {
        for flicker in [false, true] {
            setUp()
            reachPattern()
            change(pattern)
            run(0.5)
            _ = game.tap(now: now)
            var e: [Effect] = [], heard: Double?
            let start = now
            while now < start + 30 {
                if flicker { trouble = (now - start).truncatingRemainder(dividingBy: 1.4) < 0.8 ? "Blatt nicht ganz im Bild." : nil }
                else { eyes.hand = Vec2(Double(Int(now * 12.5) % 2) * 6 + 5, 5) }
                let new = run(dt)
                if !scores(new).isEmpty, heard == nil { heard = now - start }
                e += new
            }
            XCTAssertEqual(scores(e), [.unclear], "flicker \(flicker)")
            XCTAssertEqual(heard ?? 99, 8, accuracy: 1)
            XCTAssertFalse(game.wantsStore)
            XCTAssertNil(game.pattern)
            trouble = nil; eyes.hand = nil
            run(0.5)
            XCTAssertTrue(game.canTap)
            _ = game.tap(now: now)
            run(1.5)
            XCTAssertEqual(game.phase, .clearing)
        }
    }

    func testSlippedAlreadyWhenStoring() {
        reachPattern()
        change(pattern)
        eyes.edge = 1.4
        run(0.5)
        _ = game.tap(now: now)
        run(1.5)
        XCTAssertTrue(game.asksForSheet, game.note)
        // The places belong to a sheet that lay elsewhere, so setting it anew starts with a new pattern
        XCTAssertFalse(game.keepsPattern)
        game.forgetSheet(now: now)
        XCTAssertNil(game.pattern)
        _ = game.sheetPlaced(now: now, size: .landscape)
        XCTAssertEqual(game.phase, .empty)
    }

    func testLearningProblemsAreShown() {
        _ = game.sheetPlaced(now: now, size: .landscape)
        eyes.pieces = [four[0]]
        run(1.5)
        XCTAssertEqual(game.phase, .empty)
        XCTAssertTrue(game.note.hasPrefix("Ich sehe noch etwas Farbiges."))
        change([])
        run(1.5)
        change(Array(four.prefix(3)))
        run(1.5)
        XCTAssertEqual(game.phase, .colors)
        XCTAssertEqual(game.note, "Ich sehe drei von vier Teilen.")
        XCTAssertNil(game.learned)
        change(four)
        eyes.hand = Vec2(2, 18)
        run(1.5)
        XCTAssertEqual(game.note, "Hand oder Blattkante im Bild.")
        eyes.hand = nil
        run(1.5)
        XCTAssertEqual(game.phase, .pattern)
    }

    func testNewSheetKeepsColoursAndHoldsTheLookAgain() {
        reachPattern()
        change([])
        XCTAssertEqual(holds(game.forgetSheet(now: now)), [false])
        XCTAssertEqual(game.phase, .corners)
        XCTAssertNil(game.pattern)
        XCTAssertNotNil(game.learned)
        XCTAssertEqual(run(3), [])
        XCTAssertEqual(holds(game.sheetPlaced(now: now, size: .landscape)), [false])
        XCTAssertEqual(holds(run(1.5)), [true])
        XCTAssertEqual(game.phase, .pattern)

        XCTAssertEqual(holds(game.learnAgain(now: now)), [false])
        XCTAssertEqual(game.phase, .empty)
        XCTAssertNil(game.learned)
        XCTAssertEqual(holds(run(1.5)), [])
        XCTAssertEqual(game.phase, .colors)
    }

    /// The sheet has slipped while the copy was built. The pattern is stored in sheet coordinates and stays valid.
    func testNewSheetInTheMiddleOfARoundKeepsThePattern() {
        reachRebuild(pattern)
        eyes.edge = .infinity
        change(pattern)
        XCTAssertEqual(scores(run(8)), [.unclear])
        XCTAssertEqual(holds(game.forgetSheet(now: now)), [false])
        XCTAssertEqual(game.phase, .corners)
        XCTAssertFalse(game.asksForSheet, "it is being done")
        game.forgetSheet(now: now) // searched again
        XCTAssertTrue(game.keepsPattern)
        XCTAssertEqual(run(3), [])

        // The corners sit a little differently now, that is no slip
        eyes.edge = 0.8
        let placed = game.sheetPlaced(now: now, size: .landscape)
        XCTAssertEqual(holds(placed), [true])
        XCTAssertEqual(spoken(placed), [])
        XCTAssertEqual(game.phase, .rebuild)
        XCTAssertEqual(game.hint, "Das Muster gilt noch: 3 Teile, dann Hand weg.")
        XCTAssertEqual(scores(run(2)).count, 1, "the finished copy is judged at once")
        XCTAssertEqual(game.verdict?.won, true)
        XCTAssertEqual(game.round, 1)
        // After the round there is nothing to keep
        XCTAssertFalse(game.keepsPattern)
        game.forgetSheet(now: now)
        XCTAssertNil(game.pattern)
    }

    /// Pushed aside, the sheet uncovers a coloured table: that is no hand, and the way out has to be said
    func testTableBesideTheSheetIsASlip() {
        for (edge, slipped) in [(2.5, true), (0.1, false)] {
            setUp()
            reachRebuild(pattern)
            change(pattern)
            eyes.strange = true
            eyes.edge = edge
            XCTAssertEqual(scores(run(8)), [.unclear])
            XCTAssertTrue(game.keepsPattern && game.hint.contains("neu aus"), game.hint)
            XCTAssertEqual(game.asksForSheet, slipped, game.hint)
            XCTAssertEqual(game.hint.contains("ist verrutscht. Richte"), slipped, game.hint)
            XCTAssertNil(game.verdict)
        }
    }

    func testNewSheetSlippingAgainIsNoticed() {
        reachRebuild(pattern)
        game.forgetSheet(now: now)
        _ = game.sheetPlaced(now: now, size: .landscape)
        change([pattern[0], P(.rot, 21, 4), pattern[2]])
        XCTAssertEqual(scores(run(2)).count, 1)
        run(4)
        eyes.edge = 1.5
        change(pattern)
        XCTAssertEqual(scores(run(8)), [.unclear])
        XCTAssertTrue(game.asksForSheet)
    }

    /// The very first pictures after setting the sheet anew say where its edge belongs, not the finished copy
    func testNewSheetSlippingBeforeTheCopyIsNoticed() {
        for edge in [1.6, .infinity] {
            setUp()
            reachRebuild(pattern)
            game.forgetSheet(now: now)
            _ = game.sheetPlaced(now: now, size: .landscape)
            run(0.6)
            eyes.edge = edge
            change(pattern)
            XCTAssertEqual(scores(run(8)), [.unclear], "\(edge)")
            XCTAssertNil(game.verdict)
            XCTAssertTrue(game.asksForSheet && game.keepsPattern)
        }
    }

    /// Far from the corners that were just set, or out of sight although this table showed it before: pushed meanwhile
    func testNewSheetThatLiesElsewhereAtOnceIsNoticed() {
        for edge in [1.6, .infinity] {
            setUp()
            reachRebuild(pattern)
            game.forgetSheet(now: now)
            eyes.edge = edge
            _ = game.sheetPlaced(now: now, size: .landscape)
            change(pattern)
            XCTAssertEqual(scores(run(8)), [.unclear], "\(edge)")
            XCTAssertNil(game.verdict)
            // The hand was only in front of the edge
            eyes.edge = 0.2
            run(1)
            XCTAssertEqual(game.verdict?.won, true)
        }
        // A table on which the edge was never seen says nothing
        setUp()
        eyes.edge = .infinity
        reachRebuild(pattern)
        game.forgetSheet(now: now)
        _ = game.sheetPlaced(now: now, size: .landscape)
        change(pattern)
        run(3)
        XCTAssertEqual(game.verdict?.won, true)
    }

    func testAnotherToleranceJudgesTheCopyAgain() {
        game.settings.tolerance = 2.5
        reachRebuild(pattern)
        change([P(.rot, 9, 6), pattern[1], pattern[2]])
        run(8)
        XCTAssertEqual([game.checks, game.verdict?.won == false ? 1 : 0], [1, 1])
        // How long to wait and how it sounds changes nothing about what was judged
        game.settings.checkTime = 1
        game.settings.beep = 0.06
        XCTAssertEqual(run(8), [])
        // As with a slider: nothing is judged before the value rests
        for step in 1...20 { game.settings.tolerance = 2.5 + Double(step) * 0.075; XCTAssertEqual(scores(run(0.3)), []) }
        XCTAssertEqual(scores(run(2)).count, 1)
        XCTAssertEqual(game.verdict?.won, true)
        XCTAssertEqual(game.checks, 2)
        XCTAssertEqual(game.phase, .pattern)
        game.settings.tolerance = 1
        XCTAssertEqual(run(5), [], "a round that is over stays over")
    }

    /// Told that a piece is missing, somebody changes a threshold: the message goes, and what is seen now counts
    func testAnotherThresholdLooksAgain() {
        reachRebuild(pattern)
        change(Array(pattern.prefix(2)))
        XCTAssertEqual(scores(run(8)), [.unclear])
        game.settings.minArea = 0.2
        XCTAssertEqual(game.note, "")
        XCTAssertEqual(scores(run(8)), [.unclear])
        // An empty sheet has nothing to judge
        change([])
        run(3)
        game.settings.minArea = 0.3
        XCTAssertEqual(run(8), [])
    }

    func testNewSheetWhileClearing() {
        reachPattern()
        change(pattern)
        run(0.5)
        _ = game.tap(now: now)
        run(1.5)
        game.forgetSheet(now: now)
        _ = game.sheetPlaced(now: now, size: .landscape)
        XCTAssertEqual(game.phase, .clearing)
        XCTAssertEqual(scores(run(10)), [], "the pattern may still lie there")
        change([])
        XCTAssertEqual(scores(run(1.5)), [.tick])
        XCTAssertEqual(game.phase, .rebuild)
    }

    func testSheetTurnedByAQuarterGivesThePatternUp() {
        reachRebuild(pattern)
        change([])
        game.forgetSheet(now: now)
        let placed = game.sheetPlaced(now: now, size: .portrait)
        XCTAssertEqual(spoken(placed), ["Das Blatt liegt anders herum als vorher. Das alte Muster gilt nicht mehr."])
        XCTAssertEqual(game.phase, .empty)
        XCTAssertNil(game.pattern)
        run(1.5)
        XCTAssertEqual(game.phase, .pattern, "the colours are still known")
        XCTAssertTrue(game.hint.contains("gilt nicht mehr"), "it can still be read: \(game.hint)")
        // and the next change of size has nothing to say
        game.forgetSheet(now: now)
        XCTAssertEqual(spoken(game.sheetPlaced(now: now, size: .landscape)), [])
        XCTAssertEqual(game.note, "")
    }

    func testNewPatternWhileTheSheetIsBeingSet() {
        reachRebuild(pattern)
        game.forgetSheet(now: now)
        XCTAssertEqual(game.newPattern(now: now), [])
        XCTAssertEqual(game.phase, .corners)
        XCTAssertNil(game.pattern)
        _ = game.sheetPlaced(now: now, size: .landscape)
        XCTAssertEqual(game.phase, .empty)
    }

    /// While the menu is open the game gets no pictures. That must not count as rest, nor against somebody who waits.
    func testPauseInTheMiddleOfEverything() {
        reachPattern()
        change(pattern)
        run(0.5)
        _ = game.tap(now: now)
        run(0.3)
        now += 60
        XCTAssertEqual(scores(run(0.5)), [])
        XCTAssertTrue(game.wantsStore)
        run(1)
        XCTAssertEqual(game.phase, .clearing)
        change([])
        run(1.5)
        change(pattern)
        run(1.3)
        now += 60
        XCTAssertEqual(run(1.2), [])
        run(0.6)
        XCTAssertEqual(game.verdict?.won, true)
    }

    func testMissingColoursAreSaidAfterTheTones() {
        reachRebuild([P(.blau, 8, 8), P(.gruen, 20, 8)])
        change([P(.blau, 8, 8), P(.rot, 20, 8)])
        let e = run(2)
        XCTAssertEqual(spoken(e), ["Grün fehlt."])
        XCTAssertEqual(e.prefix(2), [.play(score(game.verdict!, game.settings)), .speak("Grün fehlt.")])
        // Speech does not count as sound: the corrected copy is judged as soon as the tones are over
        change([P(.blau, 8, 8), P(.gruen, 20, 8)])
        let after = run(3)
        XCTAssertEqual(game.verdict?.won, true)
        XCTAssertEqual(spoken(after), [])
    }

    func testNewPatternOnlyAfterLearning() {
        XCTAssertEqual(game.newPattern(now: now), [])
        XCTAssertEqual(game.phase, .corners)
        reachRebuild(pattern)
        _ = game.newPattern(now: now)
        XCTAssertEqual(game.phase, .pattern)
        XCTAssertNil(game.pattern)
        XCTAssertFalse(game.wantsStore)
    }

    func testNoTapOutsideTheRightPhases() {
        _ = game.tap(now: now)
        XCTAssertFalse(game.wantsStore)
        reachRebuild(pattern)
        _ = game.tap(now: now)
        XCTAssertFalse(game.wantsStore)
        XCTAssertEqual(game.phase, .rebuild)
    }

    func testSheetOutOfSightAndLongGaps() {
        reachRebuild(pattern)
        change(pattern)
        run(1.2)
        now += dt
        XCTAssertEqual(game.step(now: now, eyes: nil, trackingTrouble: nil, always: true), [])
        XCTAssertEqual(run(1.2), [])
        now += 30 // the app was in the background
        XCTAssertEqual(run(1.2), [])
        run(0.6)
        XCTAssertEqual(game.verdict?.won, true)
    }

    func testDiagnosisLooksAtEveryPictureButDecidesNothing() {
        reachPattern()
        change(pattern)
        run(0.5)
        always = true
        let looks = eyes.looks
        XCTAssertEqual(run(3), [])
        XCTAssertGreaterThan(eyes.looks, looks + 30)
        XCTAssertEqual(game.live?.pieces.count, 3)
        XCTAssertNil(game.pattern)
    }

    // MARK: Only news sounds

    let wrong = [P(.rot, 6, 15), P(.rot, 21, 13), P(.gelb, 13, 18)]

    func testOnlyTheMovedPieceSoundsAgain() {
        reachRebuild(pattern)
        change(wrong)
        var s = scores(run(2))
        XCTAssertEqual(Set(s[0].sounds.compactMap(\.piece)), [0, 1, 2], "everything is new at first")
        XCTAssertFalse(s[0].sounds.contains { $0.kind == .trend })
        run(6)
        change([wrong[0], wrong[1], P(.gelb, 13, 14.5)])
        let e = run(2)
        s = scores(e)
        XCTAssertEqual(Set(s[0].sounds.compactMap(\.piece)), [1], "from left to right: red, yellow, red")
        XCTAssertEqual(s[0].sounds.suffix(2).map(\.kind), [.trend, .trend])
        XCTAssertLessThan(s[0].total, 1.5)
        XCTAssertTrue(logs(e).last!.contains("Bewegt: gelb wärmer. Gesehen:"), logs(e).last!)
        XCTAssertEqual(game.verdict?.items.map(\.moved), [false, true, false])
        XCTAssertEqual(game.checks, 2)
        // A hit that is pulled away beeps
        run(3)
        change([wrong[0], P(.rot, 27, 13), P(.gelb, 13, 14.5)])
        s = scores(run(2))
        XCTAssertEqual(Set(s[0].sounds.map(\.kind)), [.beep, .trend])
        XCTAssertEqual(game.verdict?.items.map(\.trend), [.same, .same, .colder])
    }

    func testAWonRoundSoundsCompletely() {
        reachRebuild(pattern)
        change([pattern[0], pattern[1], P(.gelb, 13, 18)])
        run(6)
        change(pattern)
        let s = scores(run(2))
        XCTAssertEqual(s[0].sounds.compactMap(\.piece), [0, 1, 2])
        XCTAssertEqual(s[0].sounds.filter { $0.piece == nil }.count, 3)
    }

    /// An arm reaches over the field, nothing else happens: no second judgement of six seconds, but a sign
    func testNothingMovedIsOnlyATick() {
        reachRebuild(pattern)
        change(wrong)
        run(8)
        change(wrong.map { P($0.color!, $0.x + 0.4, $0.y) })
        let e = run(8)
        XCTAssertEqual(scores(e), [.tick])
        XCTAssertEqual(game.checks, 1)
        XCTAssertTrue(game.note.hasSuffix("Nichts hat sich bewegt."), game.note)
        XCTAssertTrue(logs(e).last!.hasPrefix("Nichts bewegt: Rot"), logs(e).last!)
    }

    func testTapWhileBuildingRepeatsEverything() {
        reachRebuild(pattern)
        XCTAssertFalse(game.canRepeat)
        XCTAssertEqual(game.tap(now: now), [], "nothing has been judged yet")
        change(wrong)
        run(2)
        XCTAssertEqual(game.repeatVerdict(now: now), [], "it still sounds")
        run(6)
        change([wrong[0], wrong[1], P(.gelb, 13, 14.5)])
        run(4)
        XCTAssertTrue(game.canRepeat && !game.canTap)
        let e = game.tap(now: now)
        XCTAssertEqual(scores(e), [score(game.verdict!, game.settings, all: true)])
        XCTAssertEqual(Set(scores(e)[0].sounds.compactMap(\.piece)), [0, 1, 2])
        XCTAssertFalse(game.wantsStore)
        XCTAssertEqual(game.phase, .rebuild)
        XCTAssertEqual(run(8), [], "hearing it again is no new check")
        XCTAssertEqual(game.checks, 2)
        change(pattern)
        run(2)
        XCTAssertEqual(game.verdict?.won, true)
        XCTAssertEqual(game.repeatVerdict(now: now + 20), [], "the round is over")
    }

    /// Two pieces that touch are as large as a hand. The player moves them apart and taps again; the corners are right.
    func testTouchingPiecesAreNoReasonToAlign() {
        for kind in [FieldKind.paper, .table] {
            setUp()
            game.kind = kind
            reachPattern()
            change(pattern)
            eyes.strange = true
            run(0.5)
            _ = game.tap(now: now)
            XCTAssertEqual(scores(run(3)), [.unclear])
            XCTAssertEqual(game.phase, .pattern)
            XCTAssertTrue(game.hint.hasPrefix("Berühren sich zwei Teile?"), game.hint)
            XCTAssertTrue(game.canTap && !game.asksForSheet, game.hint)
            eyes.strange = false
            change(pattern.map { P($0.color!, $0.x + 2, $0.y) })
            XCTAssertEqual(game.note, "", "it was about what lay there before")
            run(0.5)
            _ = game.tap(now: now)
            run(2)
            XCTAssertEqual(game.phase, .clearing)
        }
    }

    /// An arm passes and nothing has moved: a tick. A repetition afterwards says the same as before.
    func testRepeatAfterASilentCheck() {
        game.settings.help = .direction
        reachRebuild([P(.blau, 8, 8), P(.gruen, 20, 8)])
        change([P(.blau, 8, 18), P(.gruen, 20, 8)])
        let said = ["Blau: näher zur vorderen Kante."]
        XCTAssertEqual(spoken(run(6)), said)
        let heard = game.verdict
        change([P(.blau, 8.2, 18), P(.gruen, 20, 8)])
        XCTAssertEqual(scores(run(6)), [.tick])
        XCTAssertTrue(game.note.contains("Nichts hat sich bewegt."), game.note)
        XCTAssertEqual(game.verdict, heard)
        XCTAssertEqual(spoken(game.repeatVerdict(now: now)), said)
        run(8)
        // The moved one is right now: the hint is for one that rests
        change([P(.blau, 8, 18), P(.gruen, 27, 8)])
        run(8)
        change([P(.blau, 8, 18), P(.gruen, 20, 8)])
        XCTAssertEqual(spoken(run(6)), [])
        XCTAssertEqual(spoken(game.repeatVerdict(now: now)), said)
    }

    func testRepeatSaysWhatIsMissing() {
        game.settings.help = .direction
        reachRebuild([P(.blau, 8, 8), P(.gruen, 20, 8)])
        change([P(.blau, 8, 18), P(.rot, 20, 8)])
        let said = ["Grün fehlt. Blau: näher zur vorderen Kante."]
        XCTAssertEqual(spoken(run(4)), said, "one text, a second one would cut it off")
        XCTAssertEqual(spoken(game.repeatVerdict(now: now)), said)
    }

    func testHelp() {
        for help in Help.allCases {
            setUp()
            game.settings.help = help
            reachRebuild([P(.blau, 8, 8), P(.gelb, 20, 8)])
            change([P(.blau, 8, 18), P(.gelb, 8, 4)])
            run(6)
            change([P(.blau, 8, 18), P(.gelb, 11, 4)])
            let e = run(4)
            XCTAssertEqual(scores(e)[0].sounds.contains { $0.kind == .trend }, help != .beeps)
            XCTAssertEqual(spoken(e), help == .direction ? ["Gelb: weiter nach rechts."] : [])
        }
    }

    // MARK: Number of pieces

    func testNumberOfPiecesGrowsAndShrinks() {
        func play(_ n: Int, win: Bool) {
            let pieces = Array((pattern + [P(.blau, 3, 17), P(.gruen, 27, 3)]).prefix(n))
            reachRebuild(pieces)
            if win { change(pieces); run(9); XCTAssertEqual(game.verdict?.won, true) } else { _ = game.newPattern(now: now) }
            XCTAssertEqual(game.phase, .pattern)
        }
        XCTAssertEqual(game.suggested, 2)
        play(2, win: true)
        XCTAssertEqual(game.suggested, 3)
        XCTAssertTrue(game.hint.hasPrefix("Alles richtig! Vorschlag: 3 Teile."), game.hint)
        play(3, win: false)
        XCTAssertEqual(game.suggested, 2)
        play(2, win: false)
        XCTAssertEqual(game.suggested, 2, "never fewer than two")
        // What lies there counts, not what was suggested
        play(3, win: true)
        XCTAssertEqual(game.suggested, 4)
        play(5, win: true)
        XCTAssertEqual(game.suggested, 4)
        play(2, win: true)
        XCTAssertEqual(game.suggested, 4)
        game.fixedCount = 3
        XCTAssertEqual(game.suggested, 3)
        XCTAssertTrue(game.task.hasPrefix("Vorschlag: 3 Teile."))
        game.fixedCount = nil
        XCTAssertEqual(game.suggested, 4)
    }

    func testANewPatternBeforeBuildingIsNoDefeat() {
        reachRebuild(Array(pattern.prefix(2)))
        change(Array(pattern.prefix(2)))
        run(6)
        change(pattern)
        run(0.5)
        _ = game.tap(now: now)
        run(1.5)
        XCTAssertEqual(game.phase, .clearing)
        _ = game.newPattern(now: now)
        XCTAssertEqual(game.suggested, 3)
    }

    // MARK: The bare table between four marks

    let marks = PieceColor.allCases.map { LearnedColor(color: $0, hue: ColorInfo.of($0).hue + 3, saturation: 0.6) }

    func placeTable(_ width: Double = 34, _ depth: Double = 27) -> [Effect] {
        game.kind = .table
        return game.sheetPlaced(now: now, size: SheetSize(width: width, depth: depth), learned: marks)
    }

    func testColoursOfTheMarksSkipLearning() {
        XCTAssertEqual(holds(placeTable()), [false])
        XCTAssertEqual(game.learned, marks)
        XCTAssertEqual(game.title, "Feld leer?")
        XCTAssertEqual(holds(run(1.5)), [true])
        XCTAssertEqual(game.phase, .pattern)
        // Three colours are not enough
        setUp()
        _ = game.sheetPlaced(now: now, size: .landscape, learned: Array(marks.prefix(3)))
        XCTAssertNil(game.learned)
        run(1.5)
        XCTAssertEqual(game.phase, .colors)
    }

    /// A field that is measured is never the same to the millimetre
    func testMeasuredFieldKeepsThePattern() {
        for (width, keeps) in [(34.6, true), (36.5, false)] {
            setUp()
            _ = placeTable()
            run(1.5)
            reachRebuild(pattern)
            game.forgetSheet(now: now)
            let e = placeTable(width, 27.3)
            XCTAssertEqual(game.pattern != nil, keeps)
            XCTAssertEqual(spoken(e), keeps ? [] : ["Das Feld ist anders als vorher. Das alte Muster gilt nicht mehr."])
        }
        // The app has compared the corners, which says more than the size
        for fits in [true, false] {
            setUp()
            _ = placeTable()
            run(1.5)
            reachRebuild(pattern)
            game.forgetSheet(now: now)
            _ = game.sheetPlaced(now: now, size: SheetSize(width: fits ? 36.5 : 34, depth: 27), fits: fits)
            XCTAssertEqual(game.pattern != nil, fits)
        }
    }

    func testWordsForPaperAndTable() {
        func all() -> String {
            var out: [String] = []
            func note() { out += [game.title, game.task, game.hint] }
            note()
            _ = game.kind == .table ? placeTable() : game.sheetPlaced(now: now, size: .landscape)
            eyes.pieces = [four[0]]
            run(1.5)
            note()
            eyes.pieces = []
            run(1.5)
            note()
            if game.phase == .colors { change(four); eyes.hand = Vec2(2, 18); run(1.5); note(); eyes.hand = nil; run(1.5) }
            reachRebuild(pattern)
            change(pattern)
            eyes.strange = true
            out += logs(run(8))
            note()
            eyes.edge = 3
            change(pattern)
            out += logs(run(8))
            note()
            XCTAssertTrue(game.asksForSheet)
            return out.joined(separator: " ")
        }
        let paper = all()
        XCTAssertTrue(paper.contains("Blatt") && !paper.contains("Feld") && !paper.contains("Hütchen"), paper)
        setUp()
        game.kind = .table
        let table = all()
        XCTAssertTrue(table.contains("Feld") && table.contains("Hütchen") && !table.lowercased().contains("blatt"), table)
    }

    /// The eyes say so when one mark was pushed or cannot be seen: nil or a small number. The round goes on.
    func testOneMarkDoesNotStopTheGame() {
        for edge in [nil, 0.6] as [Double?] {
            setUp()
            _ = placeTable()
            run(1.5)
            reachRebuild(pattern)
            eyes.edge = edge
            change(pattern)
            run(2)
            XCTAssertEqual(game.verdict?.won, true)
        }
    }
}
