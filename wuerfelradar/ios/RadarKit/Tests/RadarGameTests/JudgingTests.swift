import XCTest
import RadarTypes
@testable import RadarGame

func P(_ color: PieceColor, _ x: Double, _ y: Double) -> Piece { Piece(color: color, x: x, y: y) }

/// Small generator with a seed, so that a failure can be repeated
struct Dice: RandomNumberGenerator {
    var state: UInt64
    mutating func next() -> UInt64 {
        state &+= 0x9E37_79B9_7F4A_7C15
        var z = state
        z = (z ^ (z >> 30)) &* 0xBF58_476D_1CE4_E5B9
        z = (z ^ (z >> 27)) &* 0x94D0_49BB_1331_11EB
        return z ^ (z >> 31)
    }
}

final class JudgingTests: XCTestCase {
    let settings = Settings()

    func pairs(_ a: [(Double, Double)], _ b: [(Double, Double)]) -> [[Int]] {
        assign(a.map { Vec2($0.0, $0.1) }, b.map { Vec2($0.0, $0.1) }).map { [$0.want, $0.have] }
    }

    func testHueWrapsAroundAtRed() {
        XCTAssertEqual(hueDifference(355, 10), 15)
        XCTAssertEqual(hueDifference(10, 355), 15)
        XCTAssertEqual(hueDifference(0, 180), 180)
    }

    func testLearningNeedsEveryColourOnce() throws {
        func learn(_ hues: Double...) -> Result<[LearnedColor], LearnProblem> {
            learnColors(hues.map { Piece(color: nil, x: 0, y: 0, hue: $0, saturation: 0.7) })
        }
        XCTAssertEqual(try learn(225, 350, 150, 42).get().map(\.color), [.blau, .rot, .gruen, .gelb])
        XCTAssertEqual(try learn(225, 350, 150, 42).get().map(\.hue), [225, 350, 150, 42])
        XCTAssertEqual(learn(225, 350, 150), .failure(.count(3)))
        XCTAssertEqual(learn(225, 0, 5, 50), .failure(.wrongColors), "red twice, no green")
        XCTAssertEqual(learn(225, 28, 40, 135), .failure(.tooSimilar), "orange next to yellow")
        XCTAssertEqual(learn(.nan, .nan, .nan, .nan), .failure(.wrongColors))
        XCTAssertEqual(LearnProblem.count(1).text, "Ich sehe eins von vier Teilen.")
        XCTAssertEqual(LearnProblem.count(3).text, "Ich sehe drei von vier Teilen.")
        XCTAssertEqual(LearnProblem.count(12).text, "Ich sehe 12 von vier Teilen.")
    }

    func testAssignmentTakesTheSmallestSumNotTheNearestFirst() {
        // greedy would pair 0 with 1 (distance 1) and leave a pair at distance 5
        XCTAssertEqual(pairs([(0, 0), (3, 0)], [(2, 0), (5, 0)]), [[0, 0], [1, 1]])
        XCTAssertEqual(pairs([], [(1, 1)]), [])
        XCTAssertEqual(pairs([(1, 1)], []), [])
        XCTAssertEqual(pairs([(0, 0), (9, 0)], [(8, 0)]), [[1, 0]], "fewer found than wanted")
        XCTAssertEqual(pairs([(8, 0)], [(0, 0), (9, 0)]), [[0, 1]], "more found than wanted")
    }

    func testAssignmentAgreesWithTryingEveryOrder() {
        var dice = Dice(state: 3)
        func points(_ n: Int) -> [Vec2] { (0..<n).map { _ in Vec2(.random(in: 0...29, using: &dice), .random(in: 0...21, using: &dice)) } }
        func cheapest(_ a: ArraySlice<Vec2>, _ b: [Vec2]) -> Double {
            guard let first = a.first else { return 0 }
            return b.indices.map { j in
                var rest = b
                let p = rest.remove(at: j)
                return hypot(first.x - p.x, first.y - p.y) + cheapest(a.dropFirst(), rest)
            }.min()!
        }
        for n in 1...5 { for m in n...6 { for _ in 0..<20 {
            let a = points(n), b = points(m)
            let found = assign(a, b)
            XCTAssertEqual(found.count, n)
            XCTAssertEqual(Set(found.map(\.have)).count, n)
            let sum = found.reduce(0) { $0 + hypot(a[$1.want].x - b[$1.have].x, a[$1.want].y - b[$1.have].y) }
            XCTAssertEqual(sum, cheapest(a[...], b), accuracy: 1e-9)
            XCTAssertEqual(assign(b, a).count, n)
        } } }
    }

    func testAssignmentOfManyBlobsReturns() {
        var dice = Dice(state: 5)
        let a = (0..<80).map { _ in Vec2(.random(in: 0...29, using: &dice), .random(in: 0...21, using: &dice)) }
        XCTAssertEqual(assign(a, a.shuffled(using: &dice)).count, 80)
        XCTAssertEqual(assign([Vec2(.nan, 1), Vec2(1, 1)], [Vec2(1, 1), Vec2(.infinity, 0)]).count, 2)
    }

    func testJudging() {
        let pattern = [P(.rot, 5, 5), P(.rot, 20, 10), P(.gelb, 12, 3)]
        let good = judge(pattern: pattern, found: [P(.rot, 21, 11), P(.gelb, 12, 3), P(.rot, 4, 5)], tolerance: 4)
        XCTAssertTrue(good.won)
        XCTAssertEqual(good.items.map(\.x), [4, 12, 21], "from left to right")

        XCTAssertTrue(judge(pattern: [P(.blau, 5, 5)], found: [P(.blau, 9, 5)], tolerance: 4).won, "exactly on the tolerance is a hit")
        XCTAssertFalse(judge(pattern: [P(.blau, 5, 5)], found: [P(.blau, 9.01, 5)], tolerance: 4).won)

        let wrong = judge(pattern: pattern, found: [P(.rot, 5, 5), P(.blau, 20, 10), P(.gelb, 12, 3)], tolerance: 4)
        XCTAssertEqual(wrong.missing, [.rot])
        XCTAssertEqual(wrong.items.map(\.extra), [false, false, true])
        XCTAssertNil(wrong.items[2].distance)
        XCTAssertFalse(wrong.won)

        let more = judge(pattern: [P(.rot, 5, 5)], found: [P(.rot, 25, 5), P(.rot, 5, 6)], tolerance: 4)
        XCTAssertEqual(more.items.map(\.x), [5, 25])
        XCTAssertEqual(more.items.map(\.extra), [false, true])
        XCTAssertFalse(more.won)

        let less = judge(pattern: pattern, found: [P(.rot, 20, 10)], tolerance: 4)
        XCTAssertEqual(less.missing, [.rot, .gelb])
        XCTAssertEqual(less.items.map(\.hit), [true])
        XCTAssertFalse(judge(pattern: pattern, found: [], tolerance: 4).won)
        XCTAssertFalse(judge(pattern: [], found: [], tolerance: 4).won)
    }

    func testSeveralFramesMedianMajorityAndNoGuess() throws {
        func f(_ p: Piece...) -> Sight { Sight(pieces: p) }
        let odd = Sight(odd: [P(.rot, 1, 1)]), raised = Sight(raised: true)
        let one = try combine([f(P(.rot, 5, 5)), f(P(.rot, 5.2, 5)), f(P(.rot, 9, 9)), f(P(.rot, 5.1, 5.1)), f()]).get()
        XCTAssertEqual(one[0].x, 5.15, accuracy: 1e-9)
        XCTAssertEqual(one[0].y, 5.05, accuracy: 1e-9)
        XCTAssertEqual(combine([f(P(.rot, 5, 5)), f(), f(P(.blau, 5, 5)), f(), f(P(.rot, 5, 5))]), .failure(.unsteady))
        XCTAssertEqual(combine([odd, odd, odd, f(), f()]), .failure(.odd))
        XCTAssertEqual(combine([odd, raised, raised, f(), f()]), .failure(.odd))
        XCTAssertEqual(combine([]), .failure(.unsteady))
        // two pieces of one colour found in changing order keep their places
        let two = try combine([f(P(.rot, 2, 2), P(.rot, 20, 9)), f(P(.rot, 20, 9), P(.rot, 2, 2)), f(P(.rot, 2, 2), P(.rot, 20, 9))]).get()
        XCTAssertEqual(two.map(\.x), [2, 20])
    }

    func testMeasuredHeightIsTheMedianOfTheFramesThatHaveOne() throws {
        let frames = [1.2, nil, 1.6, 9, nil].map { h -> Sight in
            var p = P(.rot, 5, 5)
            p.measuredHeight = h
            return Sight(pieces: [p])
        }
        XCTAssertEqual(try combine(frames).get()[0].measuredHeight, 1.6)
        XCTAssertNil(try combine([Sight(pieces: [P(.rot, 5, 5)])]).get()[0].measuredHeight)
    }

    func testAnnouncement() {
        XCTAssertEqual(rememberText([P(.gelb, 1, 1), P(.rot, 1, 1), P(.rot, 2, 2)]), "Gemerkt: zwei rote, ein gelbes.")
        XCTAssertEqual(rememberText([P(.gruen, 1, 1), P(.blau, 1, 1), P(.blau, 2, 2)]), "Gemerkt: ein grünes, zwei blaue.")
    }

    func testMissingColours() {
        XCTAssertEqual(missingText([.gruen]), "Grün fehlt.")
        XCTAssertEqual(missingText([.rot, .blau]), "Rot und blau fehlen.")
        XCTAssertEqual(missingText([.rot, .gelb, .blau]), "Rot, gelb und blau fehlen.")
        XCTAssertEqual(missingText([.rot, .rot]), "Zwei rote fehlen.")
        XCTAssertEqual(missingText([.gruen, .rot, .rot]), "Zwei rote und ein grünes fehlen.")
        XCTAssertEqual(missingText([]), "")
    }

    func testPauseNeverGrowsWhenAPieceComesCloser() {
        var last = Double.infinity
        for i in 0...800 {
            let p = pause(40 - Double(i) * 0.05, settings)
            XCTAssertTrue(p <= last + 1e-12 && p > 0)
            last = p
        }
        XCTAssertEqual(pause(12, settings), 0.6, accuracy: 1e-9)
        XCTAssertEqual(pause(30, settings), 0.6, accuracy: 1e-9)
        XCTAssertEqual(pause(4.001, settings), 0.07, accuracy: 0.001)
        for tolerance in [1.0, 8, 12, 15] {
            var s = settings
            s.tolerance = tolerance
            XCTAssertTrue(pause(13, s).isFinite)
        }
    }

    func testMotionIgnoresExposureAndCellsWithoutValue() {
        let a: [Float] = (0..<100).map { $0 < 10 ? 0.4 : 1 }
        XCTAssertEqual(changedShare(nil, a, settings), 100)
        XCTAssertEqual(changedShare(a, [1], settings), 100)
        XCTAssertEqual(changedShare(a, a.map { $0 * 0.6 }, settings), 0)
        var b = a
        b[50] = 0.4
        XCTAssertEqual(changedShare(a, b, settings), 1)
        b[50] = .nan
        XCTAssertEqual(changedShare(a, b, settings), 0)
        XCTAssertEqual(changedShare(a, a.map { _ in .nan }, settings), 100)
    }
}
