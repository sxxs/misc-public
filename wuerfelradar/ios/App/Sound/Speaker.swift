import AVFoundation
import RadarLog

/// Says "Gemerkt: zwei rote, ein gelbes." Speech may fail or come late, nothing waits for it.
@MainActor
final class Speaker {
    private let synthesizer = AVSpeechSynthesizer()
    private let ends = Ends()
    private var voice: AVSpeechSynthesisVoice?
    private var observer: NSObjectProtocol?
    private var timeout: Task<Void, Never>?
    var silent = false
    /// 0 to 1, as the ear counts
    var volume = 1.0
    /// The app begins or stops to speak
    var onBusy: ((Bool) -> Void)?

    init() {
        synthesizer.delegate = ends
        ends.then = { [weak self] in self?.finished($0) }
        // Somebody may load a better voice while the app is running
        observer = NotificationCenter.default.addObserver(forName: AVSpeechSynthesizer.availableVoicesDidChangeNotification, object: nil, queue: .main) { [weak self] _ in
            MainActor.assumeIsolated { self?.prepare() }
        }
    }

    /// The first look at the list of voices takes a moment, so it happens before the game starts
    func prepare() {
        Task.detached(priority: .utility) {
            let best = Self.best(AVSpeechSynthesisVoice.speechVoices())?.identifier
            await MainActor.run { self.voice = best.flatMap(AVSpeechSynthesisVoice.init(identifier:)) ?? AVSpeechSynthesisVoice(language: "de-DE") }
        }
    }

    /// Premium, then enhanced, as far as somebody has loaded them. Among the simple ones Eloquence sounds most like a robot.
    nonisolated static func best(_ voices: [AVSpeechSynthesisVoice]) -> AVSpeechSynthesisVoice? {
        func rank(_ v: AVSpeechSynthesisVoice) -> Int {
            4 * v.quality.rawValue + (v.identifier.contains("eloquence") ? 0 : 2) + (v.language == "de-DE" ? 1 : 0)
        }
        return voices.filter { $0.language.hasPrefix("de") && $0.voiceTraits.isDisjoint(with: [.isNoveltyVoice, .isPersonalVoice]) }.max { rank($0) < rank($1) }
    }

    /// For the settings: "Anna", and whether there would be a better one
    static func present() async -> (name: String, simple: Bool)? {
        await Task.detached(priority: .userInitiated) { best(AVSpeechSynthesisVoice.speechVoices()).map { ($0.name, $0.quality == .default) } }.value
    }

    func say(_ text: String) {
        let words = AVSpeechUtterance(string: text)
        words.voice = voice ?? AVSpeechSynthesisVoice(language: "de-DE")
        words.volume = silent ? 0 : Float(volume * volume)
        ends.current = ObjectIdentifier(words)
        onBusy?(true)
        timeout?.cancel()
        timeout = Task { [weak self] in
            // Speech that never comes is not reported either
            try? await Task.sleep(for: .seconds(4 + 0.15 * Double(text.count)))
            if !Task.isCancelled { self?.finished(ObjectIdentifier(words)) }
        }
        synthesizer.stopSpeaking(at: .immediate)
        synthesizer.speak(words)
        Recorder.shared.note(.sound, "Ansage: \(text)", ["voice": .text(words.voice?.identifier ?? "keine"), "silent": .flag(silent)])
    }

    func stop() {
        synthesizer.stopSpeaking(at: .immediate)
        if let current = ends.current { finished(current) }
    }

    /// Only the end of the last utterance is silence. The one before it may report its end later.
    private func finished(_ words: ObjectIdentifier) {
        guard ends.current == words else { return }
        ends.current = nil
        timeout?.cancel()
        onBusy?(false)
    }

    @MainActor private final class Ends: NSObject, AVSpeechSynthesizerDelegate {
        var current: ObjectIdentifier?
        var then: ((ObjectIdentifier) -> Void)?

        private nonisolated func tell(_ words: AVSpeechUtterance) {
            let id = ObjectIdentifier(words)
            DispatchQueue.main.async { MainActor.assumeIsolated { self.then?(id) } }
        }
        nonisolated func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didFinish words: AVSpeechUtterance) { tell(words) }
        nonisolated func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didCancel words: AVSpeechUtterance) { tell(words) }
    }
}
