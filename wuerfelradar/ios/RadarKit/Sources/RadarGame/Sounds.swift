import Foundation
import RadarTypes

public struct Sound: Equatable, Sendable {
    public enum Kind: Equatable, Sendable { case beep, hit, buzz }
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

/// Silence between two beeps in s: long when far away, short just outside the tolerance
public func pause(_ distance: Double, _ settings: Settings) -> Double {
    let span = max(0.1, settings.far - settings.tolerance)
    let t = min(1, max(0, (distance - settings.tolerance) / span))
    return settings.pauseNear * pow(settings.pauseFar / settings.pauseNear, t)
}

/// One piece after the other from left to right, and closing notes when all is right
public func score(_ verdict: Verdict, _ settings: Settings) -> Score {
    var sounds: [Sound] = [], at = 0.0
    for (i, item) in verdict.items.enumerated() {
        let f = ColorInfo.of(item.color).frequency
        if item.hit {
            sounds.append(Sound(at: at, duration: settings.hit, frequency: f, kind: .hit, piece: i))
            at += settings.hit
        } else if let distance = item.distance {
            let step = max(0.02, settings.beep + pause(distance, settings))
            var t = 0.0
            while t + settings.beep <= settings.piece + 1e-9 {
                sounds.append(Sound(at: at + t, duration: settings.beep, frequency: f, kind: .beep, piece: i))
                t += step
            }
            at += settings.piece
        } else {
            sounds.append(Sound(at: at, duration: settings.buzz, frequency: 110, kind: .buzz, piece: i))
            at += settings.buzz
        }
        at += settings.gap
    }
    if verdict.won {
        let notes = Set(verdict.items.map { ColorInfo.of($0.color).frequency }).sorted()
        for f in notes + [notes[0] * 2] {
            sounds.append(Sound(at: at, duration: 0.17, frequency: f, kind: .hit))
            at += 0.15
        }
        at += 0.2
    }
    return Score(sounds: sounds, total: at)
}

/// Far, near and hit in one colour, for trying the volume. The sounds carry 0, 1 and 2 as their piece.
public func sampleScore(_ settings: Settings) -> Score {
    let places = [settings.far, settings.tolerance + 0.12 * max(0.1, settings.far - settings.tolerance), 0]
    let items = places.enumerated().map { i, d in
        Verdict.Item(color: .gelb, x: Double(i), y: 0, extra: false, hit: i == 2, distance: d)
    }
    return score(Verdict(items: items, missing: [], won: false), settings)
}
