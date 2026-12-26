import XCTest
import RadarTypes
@testable import RadarGame

final class SoundTests: XCTestCase {
    let settings = Settings()
    let rate = 48000.0
    let pattern = [P(.rot, 5, 5), P(.gelb, 12, 3), P(.blau, 25, 5)]

    func sounds(_ pattern: [Piece], _ found: [Piece]) -> Score {
        score(judge(pattern: pattern, found: found, tolerance: 4), settings)
    }

    func testOnePieceAfterTheOther() {
        let s = sounds(pattern, [P(.rot, 5, 5), P(.gelb, 12, 13), P(.gruen, 25, 5)])
        XCTAssertEqual(s.sounds[0], Sound(at: 0, duration: 0.8, frequency: 523.25, kind: .hit, piece: 0))
        XCTAssertEqual(s.sounds.last?.kind, .buzz)
        XCTAssertEqual(s.sounds.last?.frequency, 110)
        XCTAssertEqual(s.sounds.last?.piece, 2)
        let beeps = s.sounds.filter { $0.kind == .beep }
        XCTAssertTrue(beeps.count >= 2 && beeps.allSatisfy { $0.frequency == 392 && $0.duration == 0.05 && $0.piece == 1 })
        XCTAssertEqual(beeps[0].at, 1.2, accuracy: 1e-9)
        for (a, b) in zip(s.sounds, s.sounds.dropFirst()) { XCTAssertGreaterThanOrEqual(b.at, a.at + a.duration) }
        XCTAssertGreaterThanOrEqual(s.total, s.sounds.last!.at + s.sounds.last!.duration)
    }

    private func beeps(_ cm: Double) -> [Sound] { sounds([P(.rot, 5, 0)], [P(.rot, 5, cm)]).sounds }

    /// Every centimetre is one beep, and a quarter in speed. Both have to be clearly more than the ear needs.
    func testNeighbouringCentimetresDiffer() {
        XCTAssertEqual((5...12).map { beeps(Double($0)).count }, [9, 8, 7, 6, 5, 4, 3, 2])
        for cm in 5..<12 {
            let a = beeps(Double(cm)), b = beeps(Double(cm + 1))
            XCTAssertEqual((b[1].at - b[0].at) / (a[1].at - a[0].at), 1.26, accuracy: 1e-9)
        }
        XCTAssertEqual(beeps(30).count, 2)
    }

    func testBeepsStayApart() {
        for i in 0...120 {
            var s = settings
            s.tolerance = 0
            let one = score(judge(pattern: [P(.rot, 5, 0)], found: [P(.rot, 5, 0.01 + Double(i) / 10)], tolerance: 0), s).sounds
            for (a, b) in zip(one, one.dropFirst()) { XCTAssertGreaterThan(b.at - a.at - a.duration, 0.015) }
        }
    }

    /// In 0.2.0 one moved piece took as long as all of them, up to 6.4 s
    func testOnePieceIsShort() {
        for i in 0...300 {
            let item = Verdict.Item(color: .rot, x: 0, y: 0, extra: false, hit: false, distance: 4 + Double(i) * 0.1, trend: .colder)
            XCTAssertLessThan(score(Verdict(items: [item], missing: [], won: false), settings).total, 1.5)
        }
    }

    func testTimes() {
        let s = sounds(pattern, [P(.rot, 5, 10), P(.gelb, 12, 3), P(.blau, 25, 14)])
        XCTAssertEqual(s.sounds.map(\.piece), Array(repeating: 0, count: 9) + [1] + Array(repeating: 2, count: 5))
        XCTAssertEqual(s.sounds[9].at, 8 * 0.48 * pow(1.26, -7) + 0.05 + 0.4, accuracy: 1e-9)
        XCTAssertEqual(s.sounds[10].at, s.sounds[9].at + 1.2, accuracy: 1e-9)
        XCTAssertEqual(s.total, s.sounds.last!.at + 0.05 + 0.08, accuracy: 1e-9)
        // as in the web version
        let won = sounds(pattern, pattern)
        for (a, b) in zip(won.sounds, [0, 1.2, 2.4, 3.6, 3.75, 3.9, 4.05]) { XCTAssertEqual(a.at, b, accuracy: 1e-9) }
        XCTAssertEqual(won.total, 4.4, accuracy: 1e-9)
    }

    // MARK: News only, and the trend

    private func item(_ color: PieceColor, _ cm: Double, moved: Bool = true, _ trend: Trend? = nil) -> Verdict.Item {
        Verdict.Item(color: color, x: 0, y: 0, extra: false, hit: cm <= 4, distance: cm, moved: moved, trend: trend)
    }

    func testOnlyNewsSounds() {
        let v = Verdict(items: [item(.rot, 1, moved: false), item(.gelb, 9), item(.blau, 7, moved: false)], missing: [], won: false)
        let s = score(v, settings)
        XCTAssertEqual(Set(s.sounds.map(\.piece)), [1])
        XCTAssertEqual(s.sounds[0].at, 0, "no silence for the others")
        XCTAssertEqual(Set(score(v, settings, all: true).sounds.map(\.piece)), [0, 1, 2])
        let won = Verdict(items: [item(.rot, 1, moved: false), item(.gelb, 2)], missing: [], won: true)
        XCTAssertEqual(score(won, settings).sounds.compactMap(\.piece), [0, 1])
        XCTAssertEqual(score(won, settings).sounds.count, 2 + 3)
    }

    func testTrendNotes() {
        for (trend, rises) in [(Trend.warmer, true), (.colder, false)] {
            let s = score(Verdict(items: [item(.gelb, 8, trend)], missing: [], won: false), settings).sounds
            let notes = s.suffix(2)
            XCTAssertEqual(notes.map(\.kind), [.trend, .trend])
            XCTAssertEqual(notes.map(\.piece), [0, 0], "the picture can show whose they are")
            XCTAssertEqual(notes.last!.frequency > notes.first!.frequency, rises)
            XCTAssertGreaterThan(notes.first!.at, s[s.count - 3].at + s[s.count - 3].duration)
        }
        for quiet in [item(.gelb, 8, .same), item(.gelb, 8), item(.gelb, 2, .warmer)] {
            XCTAssertFalse(score(Verdict(items: [quiet], missing: [], won: false), settings).sounds.contains { $0.kind == .trend })
        }
        var beeps = settings
        beeps.help = .beeps
        XCTAssertFalse(score(Verdict(items: [item(.gelb, 8, .colder)], missing: [], won: false), beeps).sounds.contains { $0.kind == .trend })
    }

    /// Neither a colour nor one of its octaves, and not one of the closing notes: at least a semitone from all of them
    func testTrendIsNoColour() {
        let notes = score(Verdict(items: [item(.gelb, 8, .colder)], missing: [], won: false), settings).sounds.filter { $0.kind == .trend }.map(\.frequency)
        for f in notes { for color in PieceColor.allCases { for octave in [1.0, 2, 4] {
            XCTAssertGreaterThan(abs(12 * log2(f / (ColorInfo.of(color).frequency * octave))), 0.9, "\(f) \(color)")
        } } }
    }

    func testSampleIsFarNearAndHit() {
        for tolerance in [1.0, 1.5, 4, 8] {
            var settings = Settings()
            settings.tolerance = tolerance
            let sample = sampleScore(settings), beeps = (0..<3).map { i in sample.sounds.filter { $0.piece == i && $0.kind != .trend } }
            let notes = (0..<3).map { i in sample.sounds.filter { $0.piece == i && $0.kind == .trend }.map(\.frequency) }
            XCTAssertEqual(notes.map(\.count), [2, 2, 0])
            XCTAssertTrue(notes[0][0] > notes[0][1] && notes[1][0] < notes[1][1], "falls when it is farther away, rises when it is closer")
            settings.help = .beeps
            XCTAssertFalse(sampleScore(settings).sounds.contains { $0.kind == .trend })
            XCTAssertEqual(beeps[2].map(\.kind), [.hit])
            XCTAssertGreaterThan(beeps[1].count, 2 * beeps[0].count, "\(tolerance) cm")
            XCTAssertTrue((beeps[0] + beeps[1]).allSatisfy { $0.kind == .beep })
        }
    }

    func testClosingNotes() {
        let s = sounds(pattern, pattern).sounds
        XCTAssertEqual(s.count, 3 + 4, "three hits and the closing notes")
        let closing = s.suffix(4)
        XCTAssertEqual(closing.map(\.frequency), closing.map(\.frequency).sorted(), "rising")
        XCTAssertTrue(closing.allSatisfy { $0.piece == nil })
        XCTAssertEqual(score(Verdict(items: [], missing: [], won: false), settings), Score(sounds: [], total: 0))
    }

    /// Everything the game can play
    var all: [(String, Score)] {
        [("tick", .tick), ("unclear", .unclear),
         ("won", sounds(pattern, pattern)),
         ("won with four", sounds(pattern + [P(.gruen, 8, 8)], pattern + [P(.gruen, 8, 8)])),
         ("near", sounds([P(.rot, 5, 5)], [P(.rot, 9.1, 5)])),
         ("far", sounds([P(.blau, 5, 5)], [P(.blau, 25, 5)])),
         ("warmer", score(Verdict(items: [item(.gelb, 8, .warmer)], missing: [], won: false), settings)),
         ("colder", score(Verdict(items: [item(.rot, 4.1, .colder)], missing: [], won: false), settings)),
         ("mixed", sounds(pattern, [P(.rot, 5, 5), P(.gelb, 12, 13), P(.gruen, 25, 5)]))]
    }

    func testNoClippingAndNoClicks() {
        for rate in [44100.0, 48000] {
            for (name, s) in all {
                let x = synthesize(s, sampleRate: rate)
                XCTAssertEqual(x.count, Int((s.total * rate).rounded(.up)), name)
                XCTAssertTrue(x.allSatisfy(\.isFinite), name)
                XCTAssertLessThan(x.map(abs).max()!, 0.95, name)
                XCTAssertEqual(x[0], 0, accuracy: 1e-4, name)
                XCTAssertEqual(x.last!, 0, accuracy: 1e-3, name)
                // a click is a jump: no step may be larger than the steepest tone needs
                let step = zip(x, x.dropFirst()).map { abs($1 - $0) }.max()!
                XCTAssertLessThan(step, 0.2, name)
                // and it stands out at the ends of a sound, where the tone itself is still quiet.
                // Each sound alone, because the closing notes overlap a little.
                for sound in s.sounds {
                    let y = synthesize(Score(sounds: [sound], total: s.total), sampleRate: rate)
                    let ends = [sound.at, sound.at + sound.duration].flatMap { t -> [Float] in
                        let i = Int(t * rate)
                        return (max(1, i - 8)..<min(y.count, i + 8)).map { abs(y[$0] - y[$0 - 1]) }
                    }
                    XCTAssertLessThan(ends.max()!, 0.012, "\(name) \(sound)")
                }
            }
        }
    }

    func testPausesAreSilentAndTonesAreLoud() {
        for (name, s) in all {
            let x = synthesize(s, sampleRate: rate)
            var sounding = [Bool](repeating: false, count: x.count)
            for sound in s.sounds {
                let range = Int(sound.at * rate)...min(x.count - 1, Int((sound.at + sound.duration) * rate) + 1)
                for i in range { sounding[i] = true }
                let rms = (range.reduce(0.0) { $0 + Double(x[$1] * x[$1]) } / Double(range.count)).squareRoot()
                XCTAssertGreaterThan(rms, 0.08, "\(name) \(sound.kind)")
            }
            for i in x.indices where !sounding[i] { XCTAssertEqual(x[i], 0, name) }
        }
    }

    /// Strength of one frequency
    func strength(_ x: ArraySlice<Float>, _ f: Double) -> Double {
        var c = 0.0, s = 0.0
        for (n, v) in x.enumerated() { let w = 2 * Double.pi * f * Double(n) / rate; c += Double(v) * cos(w); s += Double(v) * sin(w) }
        return (c * c + s * s).squareRoot() / Double(x.count)
    }

    func testEveryColourKeepsItsPitch() {
        for color in PieceColor.allCases {
            for kind in [Sound.Kind.beep, .hit] {
                let own = ColorInfo.of(color).frequency
                let x = synthesize(Score(sounds: [Sound(at: 0, duration: kind == .hit ? 0.8 : 0.05, frequency: own, kind: kind)], total: 0.8), sampleRate: rate)
                let mine = strength(x[...], own)
                for other in PieceColor.allCases where other != color {
                    XCTAssertGreaterThan(mine, strength(x[...], ColorInfo.of(other).frequency), "\(color) \(kind)")
                }
            }
        }
    }

    func testBuzzIsHeardOnASmallSpeaker() {
        let x = synthesize(Score(sounds: [Sound(at: 0, duration: 0.35, frequency: 110, kind: .buzz)], total: 0.35), sampleRate: rate)
        let low = [1.0, 2].map { strength(x[...], 110 * $0) }.reduce(0, +), high = (3...9).map { strength(x[...], 110 * Double($0)) }.reduce(0, +)
        XCTAssertGreaterThan(high, low)
    }

    func testStrangeInput() {
        XCTAssertEqual(synthesize(Score(sounds: [], total: 0), sampleRate: rate), [])
        XCTAssertEqual(synthesize(.tick, sampleRate: 0), [])
        XCTAssertEqual(synthesize(Score(sounds: [Sound(at: 0, duration: 0, frequency: 440, kind: .hit)], total: 0.01), sampleRate: rate).max(), 0)
        let loud = Score(sounds: (0..<6).map { _ in Sound(at: 0, duration: 0.5, frequency: 440, kind: .hit) }, total: 0.5)
        XCTAssertLessThan(synthesize(loud, sampleRate: rate).map(abs).max()!, 1)
        XCTAssertGreaterThan(synthesize(Score(sounds: [Sound(at: 0, duration: 0.5, frequency: 440, kind: .hit)], total: 0), sampleRate: rate).count, 0)
    }
}
