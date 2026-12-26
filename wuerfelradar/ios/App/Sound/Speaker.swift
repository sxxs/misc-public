import AVFoundation
import RadarLog

/// Says "Gemerkt: zwei rote, ein gelbes." Speech may fail or come late, nothing waits for it.
@MainActor
final class Speaker {
    private let synthesizer = AVSpeechSynthesizer()
    private var voice: AVSpeechSynthesisVoice?
    var silent = false
    /// 0 to 1, as the ear counts
    var volume = 1.0

    /// The first look at the list of voices takes a moment, so it happens before the game starts
    func prepare() {
        Task.detached(priority: .utility) {
            let german = AVSpeechSynthesisVoice.speechVoices().filter { $0.language == "de-DE" && !$0.voiceTraits.contains(.isNoveltyVoice) }
            let best = german.max { $0.quality.rawValue < $1.quality.rawValue }?.identifier
            await MainActor.run { self.voice = best.flatMap(AVSpeechSynthesisVoice.init(identifier:)) ?? AVSpeechSynthesisVoice(language: "de-DE") }
        }
    }

    func say(_ text: String) {
        let words = AVSpeechUtterance(string: text)
        words.voice = voice ?? AVSpeechSynthesisVoice(language: "de-DE")
        words.volume = silent ? 0 : Float(volume * volume)
        synthesizer.stopSpeaking(at: .immediate)
        synthesizer.speak(words)
        Recorder.shared.note(.sound, "Ansage: \(text)", ["voice": .text(words.voice?.identifier ?? "keine"), "silent": .flag(silent)])
    }

    func stop() { synthesizer.stopSpeaking(at: .immediate) }
}
