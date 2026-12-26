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

    func testCloserMeansMoreBeeps() {
        func n(_ y: Double) -> Int { sounds([P(.rot, 5, 0)], [P(.rot, 5, y)]).sounds.count }
        // calculated with the web version
        let distances = [4.001, 4.5, 5, 6, 7, 8, 9, 10, 11, 12, 30]
        XCTAssertEqual(distances.map(n), [10, 9, 9, 7, 6, 5, 4, 3, 3, 2, 2])
        let pauses = [0.070019, 0.08006, 0.091565, 0.119774, 0.156673, 0.204939, 0.268075, 0.350661, 0.45869, 0.6, 0.6]
        for (d, p) in zip(distances, pauses) { XCTAssertEqual(pause(d, settings), p, accuracy: 1e-6) }
    }

    func testTimesOfTheWebVersion() {
        let s = sounds(pattern, [P(.rot, 5, 10), P(.gelb, 12, 3), P(.blau, 25, 14)])
        let at = [0, 0.141565, 0.28313, 0.424695, 0.56626, 0.707825, 0.84939, 0.990955, 1.13252, 1.6, 2.8, 3.118075, 3.43615, 3.754225]
        XCTAssertEqual(s.sounds.count, at.count)
        for (a, b) in zip(s.sounds, at) { XCTAssertEqual(a.at, b, accuracy: 1e-5) }
        XCTAssertEqual(s.total, 4.4, accuracy: 1e-9)
        let won = sounds(pattern, pattern)
        for (a, b) in zip(won.sounds, [0, 1.2, 2.4, 3.6, 3.75, 3.9, 4.05]) { XCTAssertEqual(a.at, b, accuracy: 1e-9) }
        XCTAssertEqual(won.total, 4.4, accuracy: 1e-9)
    }

    func testSampleIsFarNearAndHit() {
        for tolerance in [1.0, 1.5, 4, 8] {
            var settings = Settings()
            settings.tolerance = tolerance
            let sample = sampleScore(settings), beeps = (0..<3).map { i in sample.sounds.filter { $0.piece == i } }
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
