import Foundation
import RadarTypes

public struct Sound: Equatable, Sendable {
    public enum Kind: Equatable, Sendable { case beep, hit, buzz, trend }
    /// s from the start of the score
    public var at: Double
    public var duration: Double
    /// Hz
    public var frequency: Double
    public var kind: Kind
    /// index into Verdict.items, so that the picture can show which piece is meant
    public var piece: Int?
    public init(at: Double, duration: Double, frequency: Double, kind: Kind, piece: Int? = nil) {
        self.at = at; self.duration = duration; self.frequency = frequency; self.kind = kind; self.piece = piece
    }
}

public struct Score: Equatable, Sendable {
    public var sounds: [Sound]
    /// s, including the silence at the end
    public var total: Double
    public init(sounds: [Sound], total: Double) { self.sounds = sounds; self.total = total }

    /// Something was understood, go on
    public static let tick = Score(sounds: [Sound(at: 0, duration: 0.09, frequency: 784, kind: .hit)], total: 0.09)
    /// No judgement: the app could not see properly
    public static let unclear = Score(sounds: [Sound(at: 0, duration: 0.14, frequency: 220, kind: .hit),
                                               Sound(at: 0.2, duration: 0.14, frequency: 220, kind: .hit)], total: 0.34)
}

/// How a distance sounds. Two things say the same: every centimetre closer is one beep more, and the beeps follow each
/// other a quarter faster. Whoever cannot count that fast hears the speed, and few slow beeps can be counted.
/// The same distance sounds the same with every tolerance.
public func beat(_ distance: Double, _ settings: Settings) -> (count: Int, step: Double) {
    let nearer = distance.isFinite ? min(settings.far, max(0, settings.far - distance)) : 0
    return (Beat.fewest + Int(nearer.rounded()), max(Beat.fastest, Beat.slowest * pow(Beat.perCm, -nearer)))
}

private enum Beat {
    static let fewest = 2, perCm = 1.26
    /// s from one beep to the next: at `Settings.far`, and where single beeps can just be told apart. Only a tolerance
    /// below 3 cm gets there.
    static let slowest = 0.48, fastest = 0.055
}

/// Two notes behind the beeps. High, soft and outside the chord of the colours, so that they are neither a colour nor
/// the closing notes.
private enum TrendNotes {
    static let low = 932.33, high = 1396.91 // Hz
    static let wait = 0.08, note = 0.1 // s
}

/// s of silence at the end
private let tail = 0.08

/// One piece after the other from left to right, only those with news, and closing notes when all is right.
/// `all`: every piece, for hearing a judgement again.
public func score(_ verdict: Verdict, _ settings: Settings, all: Bool = false) -> Score {
    var sounds: [Sound] = [], at = 0.0
    for (i, item) in verdict.items.enumerated() where all || verdict.won || item.moved {
        if !sounds.isEmpty { at += settings.gap }
        let f = ColorInfo.of(item.color).frequency
        if item.hit {
            sounds.append(Sound(at: at, duration: settings.hit, frequency: f, kind: .hit, piece: i))
            at += settings.hit
        } else if let distance = item.distance {
            let (count, step) = beat(distance, settings), beep = min(settings.beep, 0.6 * step)
            for n in 0..<count { sounds.append(Sound(at: at + Double(n) * step, duration: beep, frequency: f, kind: .beep, piece: i)) }
            at += Double(count - 1) * step + beep
            guard settings.help != .beeps, let trend = item.trend, trend != .same else { continue }
            at += TrendNotes.wait
            for f in trend == .warmer ? [TrendNotes.low, TrendNotes.high] : [TrendNotes.high, TrendNotes.low] {
                sounds.append(Sound(at: at, duration: TrendNotes.note, frequency: f, kind: .trend, piece: i))
                at += TrendNotes.note
            }
        } else {
            sounds.append(Sound(at: at, duration: settings.buzz, frequency: 110, kind: .buzz, piece: i))
            at += settings.buzz
        }
    }
    guard !sounds.isEmpty else { return Score(sounds: [], total: 0) }
    guard verdict.won else { return Score(sounds: sounds, total: at + tail) }
    at += settings.gap
    let notes = Set(verdict.items.map { ColorInfo.of($0.color).frequency }).sorted()
    for f in notes + [notes[0] * 2] {
        sounds.append(Sound(at: at, duration: 0.17, frequency: f, kind: .hit))
        at += 0.15
    }
    return Score(sounds: sounds, total: at + 0.2)
}

/// Far, near and hit in one colour, for trying the volume. The sounds carry 0, 1 and 2 as their piece. With the help
/// "wärmer/kälter" the far one has moved away and the near one closer, so that both pairs of notes are heard once.
public func sampleScore(_ settings: Settings) -> Score {
    let places = [settings.far, settings.tolerance + 0.12 * max(0.1, settings.far - settings.tolerance), 0]
    let items = places.enumerated().map { i, d in
        Verdict.Item(color: .gelb, x: Double(i), y: 0, extra: false, hit: i == 2, distance: d, trend: [.colder, .warmer, nil][i])
    }
    return score(Verdict(items: items, missing: [], won: false), settings)
}
