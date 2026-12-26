import XCTest
import RadarTypes
@testable import RadarGame

/// A sheet with things on it, without any camera
final class FakeEyes: Eyes {
    var pieces: [Piece] = []
    /// Place of a hand, nil if there is none
    var hand: Vec2?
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
        return Sight(pieces: flicker && looks % 2 == 0 ? Array(seen.dropLast()) : seen, raised: hand != nil)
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
        _ = game.sheetPlaced(now: now)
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
        XCTAssertEqual(game.sheetPlaced(now: now), [.holdLook(false)])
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
            XCTAssertEqual(game.hint, "Das Blatt oder das iPhone ist verrutscht. Setz die Ecken neu.")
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
        XCTAssertTrue(game.hint.contains("Ecken neu"), game.hint)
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
        XCTAssertTrue(game.note.contains("Setz die Ecken bald neu."))
    }

    func testLearningProblemsAreShown() {
        _ = game.sheetPlaced(now: now)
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
        reachRebuild(pattern)
        XCTAssertEqual(holds(game.forgetSheet(now: now)), [false])
        XCTAssertEqual(game.phase, .corners)
        XCTAssertNil(game.pattern)
        XCTAssertNotNil(game.learned)
        XCTAssertEqual(run(3), [])
        XCTAssertEqual(holds(game.sheetPlaced(now: now)), [false])
        XCTAssertEqual(holds(run(1.5)), [true])
        XCTAssertEqual(game.phase, .pattern)

        XCTAssertEqual(holds(game.learnAgain(now: now)), [false])
        XCTAssertEqual(game.phase, .empty)
        XCTAssertNil(game.learned)
        XCTAssertEqual(holds(run(1.5)), [])
        XCTAssertEqual(game.phase, .colors)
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
}
