import Foundation

/// How a kind of sound is made. Weights are scaled to a sum of 1, so a voice never gets louder than its gain.
private struct Voice {
    /// ratio to the fundamental, weight, time constant of the decay (s)
    var partials: [(ratio: Double, weight: Double, decay: Double)]
    var gain, attack, release: Double
    /// growl: share of the loudness that swings, and how fast (Hz)
    var swing = 0.0, rate = 0.0

    init(for sound: Sound) {
        let d = sound.duration
        switch sound.kind {
        case .beep:
            // A marimba bar sounds its fundamental, the double octave and a short knock far above.
            // The tone dies within its 50 ms: the ear must find silence between the beeps.
            partials = [(1, 1, d * 0.6), (2, 0.18, d * 0.4), (4, 0.34, d * 0.25), (10, 0.1, d * 0.08)]
            gain = 0.85; attack = 0.003; release = d * 0.3
        case .hit where d < 0.3:
            partials = [(1, 1, d * 0.5), (2, 0.3, d * 0.4), (4, 0.2, d * 0.2)]
            gain = 0.75; attack = 0.005; release = d * 0.4
        case .hit:
            partials = [(1, 1, d * 1.6), (2, 0.38, d * 1.1), (3, 0.2, d * 0.7), (4, 0.12, d * 0.3)]
            gain = 0.75; attack = 0.014; release = min(0.16, d * 0.4)
        case .trend:
            // Nearly a whistle: colours sound like wood or a bell
            partials = [(1, 1, d * 2), (3, 0.06, d)]
            gain = 0.5; attack = 0.012; release = d * 0.35
        case .buzz:
            // The speaker of a phone hardly plays 110 Hz: the overtones carry the pitch
            partials = (1...9).map { (Double($0), exp(-Double($0) / 5), d * 2) }
            gain = 0.8; attack = 0.02; release = d * 0.3
            swing = 0.4; rate = 27.5
        }
        attack = min(attack, d * 0.2)
    }
}

/// Mono samples between -1 and 1. Every sound starts and ends in silence and stays within its own duration.
public func synthesize(_ score: Score, sampleRate: Double) -> [Float] {
    guard sampleRate.isFinite, sampleRate > 0 else { return [] }
    let end = score.sounds.map { $0.at + $0.duration }.reduce(score.total, max)
    guard end.isFinite, end > 0 else { return [] }
    var out = [Double](repeating: 0, count: Int((end * sampleRate).rounded(.up)))
    for sound in score.sounds where sound.duration > 0 && sound.at >= 0 {
        let voice = Voice(for: sound), d = sound.duration
        let partials = voice.partials.filter { $0.ratio * sound.frequency < 0.45 * sampleRate }
        let sum = partials.reduce(0) { $0 + $1.weight }
        guard sum > 0 else { continue }
        let first = Int((sound.at * sampleRate).rounded(.up)), last = min(out.count - 1, Int((sound.at + d) * sampleRate))
        guard first <= last else { continue }
        for i in first...last {
            let t = Double(i) / sampleRate - sound.at
            var x = 0.0
            for p in partials { x += p.weight * exp(-t / p.decay) * sin(2 * .pi * p.ratio * sound.frequency * t) }
            let edge = ramp(t / voice.attack) * ramp((d - t) / voice.release)
            let growl = 1 - voice.swing * (0.5 - 0.5 * cos(2 * .pi * voice.rate * t))
            out[i] += voice.gain * edge * growl * x / sum
        }
    }
    // Sounds of a score overlap only at the ends of the closing notes; this catches any other list
    let peak = out.reduce(0) { max($0, abs($1)) }
    let scale = peak > 0.95 ? 0.95 / peak : 1
    return out.map { Float($0 * scale) }
}

/// From 0 to 1 without a corner at either end
private func ramp(_ t: Double) -> Double { 0.5 - 0.5 * cos(.pi * min(1, max(0, t))) }
