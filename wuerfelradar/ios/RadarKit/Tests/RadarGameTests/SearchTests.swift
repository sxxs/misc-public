import Foundation
import XCTest
import RadarTypes
@testable import RadarGame

/// How many checks do simple players need until the copy is right? They hear imprecisely and put things down imprecisely.
/// All numbers about people here are guesses, so only the order of the results means something, not their size.
/// WUERFELRADAR_RUNDEN=2000 swift test --filter SearchTests gives the table with less noise.
final class SearchTests: XCTestCase {
    /// How a check sounds
    enum Coding: String, CaseIterable {
        /// 0.2.0: every piece at every check, 1.2 s of beeps each
        case old, beeps, trend, direction
        var help: Help { Help(rawValue: rawValue) ?? .beeps }
    }
    enum Player: String, CaseIterable {
        /// Goes on when it was right, turns off when it was wrong
        case child
        /// Remembers every circle on which the place may lie
        case thinker
    }

    /// Count and speed of a row of beeps, as played or as heard
    struct Row { var count: Double, step: Double }

    static func old(_ distance: Double) -> Row {
        let t = min(1, max(0, (distance - 4) / 8)), step = 0.05 + 0.07 * pow(0.6 / 0.07, t)
        return Row(count: (1.15 / step + 1e-9).rounded(.down) + 1, step: step)
    }
    static func row(_ distance: Double, _ coding: Coding) -> Row {
        if coding == .old { return old(distance) }
        let b = beat(distance, Settings())
        return Row(count: Double(b.count), step: b.step)
    }

    /// Up to four beeps are counted without a mistake. The speed is remembered to about a quarter, better when there is
    /// more than one gap to listen to.
    static func countError(_ n: Double) -> Double { n <= 4 ? 0.25 : 0.18 * n }
    static func speedError(_ n: Double) -> Double { 0.25 / min(3, max(1, n - 1)).squareRoot() }
    static func surprise(_ heard: Row, _ real: Row) -> Double {
        let a = (heard.count - real.count) / countError(real.count), b = log(heard.step / real.step) / speedError(real.count)
        return (a * a + b * b) / 2
    }

    struct Dice {
        var random: SplitMix
        mutating func uniform(_ a: Double, _ b: Double) -> Double { .random(in: a..<b, using: &random) }
        mutating func normal(_ sd: Double) -> Double { sd * (-2 * log(1 - uniform(0, 1))).squareRoot() * cos(2 * .pi * uniform(0, 1)) }
    }
    struct SplitMix: RandomNumberGenerator {
        var state: UInt64
        mutating func next() -> UInt64 {
            state &+= 0x9E3779B97F4A7C15
            var z = state
            z = (z ^ (z >> 30)) &* 0xBF58476D1CE4E5B9
            z = (z ^ (z >> 27)) &* 0x94D049BB133111EB
            return z ^ (z >> 31)
        }
    }

    /// What a player knows about one piece
    struct Mind {
        var at: Vec2
        var hit = false
        /// cm, as it seems to the player
        var distance = 0.0
        // child
        var before: Vec2?, heardBefore = 0.0, way = 0.0
        // thinker: places where it may belong
        var guesses: [Vec2] = []
    }

    /// Checks and s of sound until everything is right
    static func round(_ coding: Coding, _ player: Player, pieces: Int, seed: UInt64) -> (checks: Int, sound: Double) {
        var dice = Dice(random: SplitMix(state: seed)), settings = Settings()
        settings.help = coding.help
        let colors = PieceColor.allCases.prefix(pieces), wide = 30.0, deep = 22.0, hand = 0.6
        func inside(_ p: Vec2) -> Vec2 { Vec2(min(wide - 1, max(1, p.x)), min(deep - 1, max(1, p.y))) }
        func place(_ p: Vec2) -> Vec2 { inside(Vec2(p.x + dice.normal(hand), p.y + dice.normal(hand))) }
        func far(_ a: Vec2, _ b: Vec2) -> Double { hypot(a.x - b.x, a.y - b.y) }

        let want = colors.map { P($0, dice.uniform(3, wide - 3), dice.uniform(3, deep - 3)) }
        // Remembered about 6 cm off, as in the round that was logged on a real table
        var minds = want.map { w -> Mind in
            let memory = inside(Vec2(w.x + dice.normal(5), w.y + dice.normal(5)))
            var m = Mind(at: memory)
            m.way = dice.uniform(0, 2 * .pi)
            if player == .thinker { m.guesses = (0..<300).map { _ in inside(Vec2(memory.x + dice.normal(5), memory.y + dice.normal(5))) } }
            return m
        }
        var heard: [Verdict.Item] = [], sound = 0.0, busy: Int?

        for check in 1...60 {
            var verdict = judge(pattern: want, found: zip(colors, minds).map { P($0, $1.at.x, $1.at.y) }, tolerance: settings.tolerance)
            heard = verdict.compare(with: heard)
            sound += coding == .old ? verdict.items.reduce(0) { $0 + ($1.hit ? 1.2 : 1.6) } + (verdict.won ? 0.95 : 0) : score(verdict, settings).total
            if verdict.won { return (check, sound) }
            let farthest = verdict.items.filter { $0.moved && $0.direction != nil }.max { $0.distance! < $1.distance! }

            for item in verdict.items where item.moved {
                let i = colors.firstIndex(of: item.color)!
                minds[i].hit = item.hit
                if item.hit { continue }
                let real = row(item.distance!, coding)
                let ear = Row(count: max(1, (real.count + dice.normal(countError(real.count))).rounded()), step: real.step * exp(dice.normal(speedError(real.count))))
                let trend = settings.help == .beeps ? nil : item.trend, way = settings.help == .direction && item == farthest ? item.direction : nil
                minds[i].heardBefore = minds[i].distance
                minds[i].distance = stride(from: 4.25, through: 13, by: 0.25).min { surprise(ear, row($0, coding)) < surprise(ear, row($1, coding)) }!
                switch player {
                case .child: turn(&minds[i], trend, way)
                case .thinker:
                    let now = minds[i].at, before = minds[i].before, all = minds[i].guesses
                    let weights = all.map { g -> Double in
                        let d = far(g, now)
                        var w = d <= 4 ? 1e-9 : exp(-surprise(ear, row(d, coding)))
                        if let trend, let before {
                            let change = d - far(g, before)
                            if (trend == .warmer && change > -0.5) || (trend == .colder && change < 0.5) || (trend == .same && abs(change) > 0.5) { w *= 1e-3 }
                        }
                        if let way, Direction(from: now, to: g) != way { w *= 1e-3 }
                        return w + 1e-12
                    }
                    let sum = weights.reduce(0, +)
                    // Drawn anew by weight, a little beside the old ones, because nobody remembers to the millimetre
                    var k = 0, reached = weights[0] / sum
                    let shift = dice.uniform(0, 1)
                    minds[i].guesses = all.indices.map { n in
                        while (Double(n) + shift) / Double(all.count) > reached, k < all.count - 1 { k += 1; reached += weights[k] / sum }
                        return inside(Vec2(all[k].x + dice.normal(0.7), all[k].y + dice.normal(0.7)))
                    }
                }
            }

            // One piece after the other, as the players did: first the one that seems farthest off, until it is right
            if busy == nil || minds[busy!].hit { busy = minds.indices.filter { !minds[$0].hit }.max { minds[$0].distance < minds[$1].distance } }
            guard let i = busy else { continue }
            let old = minds[i].at
            switch player {
            case .child:
                let step = max(3, 0.8 * minds[i].distance)
                minds[i].at = place(Vec2(old.x + step * cos(minds[i].way), old.y + step * sin(minds[i].way)))
            case .thinker:
                let all = minds[i].guesses
                func good(_ p: Vec2) -> Int { all.reduce(0) { $0 + (far($1, p) < 4 ? 1 : 0) } }
                minds[i].at = place(all.indices.filter { $0 % 12 == 0 }.map { all[$0] }.max { good($0) < good($1) }!)
            }
            minds[i].before = old
        }
        return (60, sound)

        /// Where the child goes next
        func turn(_ m: inout Mind, _ trend: Trend?, _ way: Direction?) {
            if let way {
                m.way = switch way { case .right: 0; case .away: .pi / 2; case .left: .pi; case .closer: -.pi / 2 }
                return
            }
            guard let before = m.before else { return }
            let gone = atan2(m.at.y - before.y, m.at.x - before.x), side = dice.uniform(0, 1) < 0.5 ? 1.0 : -1
            let better = trend ?? (m.distance < m.heardBefore ? .warmer : m.distance > m.heardBefore ? .colder : .same)
            switch better {
            case .warmer: m.way = gone + dice.normal(0.3)
            case .same: m.way = gone + side * .pi / 2
            case .colder: m.way = gone + side * dice.uniform(1.9, 2.8)
            }
        }
    }

    func testMoreHelpNeedsFewerChecks() {
        let rounds = Int(ProcessInfo.processInfo.environment["WUERFELRADAR_RUNDEN"] ?? "") ?? 150
        for player in Player.allCases {
            for pieces in 2...4 {
                var checks: [Coding: Double] = [:], sound: [Coding: Double] = [:]
                for coding in Coding.allCases {
                    let all = (0..<rounds).map { Self.round(coding, player, pieces: pieces, seed: UInt64($0 + 1)) }
                    checks[coding] = Double(all.map(\.checks).reduce(0, +)) / Double(rounds)
                    sound[coding] = all.map(\.sound).reduce(0, +) / Double(rounds)
                    let sorted = all.map(\.checks).sorted()
                    print("\(player) \(pieces) pieces, \(coding): \(decimal(checks[coding]!)) checks, 90 % within \(sorted[rounds * 9 / 10]), \(decimal(sound[coding]!)) s of sound")
                }
                if pieces < 3 { continue } // too few checks to tell luck from help
                XCTAssertLessThan(sound[.beeps]!, 0.8 * sound[.old]!)
                XCTAssertLessThan(checks[.trend]!, 1.1 * checks[.beeps]!, "\(player) \(pieces)")
                XCTAssertLessThan(checks[.direction]!, checks[.beeps]!, "\(player) \(pieces)")
            }
        }
    }

    /// Before and after, for the choice of the numbers in Sounds.swift. The difference is that between one centimetre
    /// and the next in units of what such an ear confuses.
    func testTableOfDistances() {
        for coding in [Coding.old, .beeps] {
            var least = Double.infinity
            for cm in 5...12 {
                let a = Self.row(Double(cm), coding), b = Self.row(Double(cm + 1), coding), apart = (2 * Self.surprise(b, a)).squareRoot()
                if cm < 12 { least = min(least, apart) }
                print("\(coding) \(cm) cm: \(Int(a.count)) beeps, \(decimal(a.step * 1000, 0)) ms apart, \(decimal((a.count - 1) * a.step + 0.05, 2)) s, next one \(decimal(apart, 2))")
            }
            if coding == .beeps { XCTAssertGreaterThan(least, 0.9) }
        }
    }
}
