import AVFoundation
import Observation
import QuartzCore
import RadarGame
import RadarLog
import Speech
import UIKit

/// Waits for "Merken", "Neues Muster" and "Noch mal". Everything is recognised on the iPhone, nothing is kept, and the
/// log gets the command and never another word: people talk at the table.
///
/// SFSpeechRecognizer and not SpeechAnalyzer: it runs from iOS 17 on, takes the German that is there for dictation and
/// can be told to stay on the device. SpeechAnalyzer needs iOS 26 and asks Apple's servers for a model of its own.
@MainActor @Observable
final class Listener {
    /// The microphone is open and the app waits for a word
    private(set) var isListening = false
    /// Why it does not work although it should
    private(set) var problem: String?

    /// Only what makes sense now. Without any the microphone is closed.
    @ObservationIgnored var awaited: Set<VoiceCommand> = [] { didSet { if awaited != oldValue { settle() } } }
    @ObservationIgnored var onCommand: ((VoiceCommand) -> Void)?

    /// Sounds of the app itself, during which it does not listen
    enum Own { case tones, speech }

    @ObservationIgnored private let sound: SoundPlayer
    @ObservationIgnored private var recognizer: SFSpeechRecognizer?
    @ObservationIgnored private var started = false
    @ObservationIgnored private var busy: Set<Own> = []
    @ObservationIgnored private var ear: Ear?
    @ObservationIgnored private var turn: Turn?
    /// Its recording has ended, the final text is on its way
    @ObservationIgnored private var asked: Turn?
    @ObservationIgnored private var watch: Task<Void, Never>?
    @ObservationIgnored private var observers: [NSObjectProtocol] = []
    @ObservationIgnored private var quietUntil = 0.0
    @ObservationIgnored private var opened = 0.0
    @ObservationIgnored private var failures = 0

    private static let german = Locale(identifier: "de-DE")
    /// s
    private enum Time {
        /// The room still sounds after the app has ended
        static let echo = 0.3
        /// Talk without a command is forgotten soon after the last word
        static let forget = 1.5
        static let longest = 45.0
        /// For the final text after the end of the recording
        static let answer = 3.0
        static let retry = 30.0
    }

    /// One recording, from the first word to the end of a call
    private final class Turn {
        let request: SFSpeechAudioBufferRecognitionRequest
        var task: SFSpeechRecognitionTask?
        let begun = CACurrentMediaTime()
        var text = "", changed = CACurrentMediaTime()
        /// A command may have been said
        var hope: VoiceCommand?
        var ended: Double?
        init(_ request: SFSpeechAudioBufferRecognitionRequest) { self.request = request }
    }

    init(sound: SoundPlayer, speaker: Speaker) {
        self.sound = sound
        sound.onBusy = { [weak self] in self?.pause($0, .tones) }
        speaker.onBusy = { [weak self] in self?.pause($0, .speech) }
        let center = NotificationCenter.default
        for name in [UIApplication.didEnterBackgroundNotification, AVAudioSession.interruptionNotification, AVAudioSession.mediaServicesWereResetNotification] {
            // Whatever has taken the microphone away: closed now, and opened anew by `check` when the sound is back
            observers.append(center.addObserver(forName: name, object: nil, queue: .main) { [weak self] _ in MainActor.assumeIsolated { self?.close(for: 1) } })
        }
        observers.append(center.addObserver(forName: .AVAudioEngineConfigurationChange, object: nil, queue: .main) { [weak self] note in
            let changed = (note.object as? AVAudioEngine).map(ObjectIdentifier.init)
            MainActor.assumeIsolated {
                guard let self, let ear = self.ear, ObjectIdentifier(ear.engine) == changed else { return }
                self.lost() // another microphone, perhaps with another format
            }
        })
    }

    // MARK: For the game

    /// Never asks for a permission. Without one, or without German on the device, nothing happens but a line in the log.
    func start() {
        guard !started else { return }
        problem = nil
        if let refusal = Self.refusal, refusal != .german { // that may only take a moment, `listen` finds out
            problem = refusal.text
            return Recorder.shared.note(.problem, "Sprachbefehle gehen nicht: \(refusal.rawValue)")
        }
        started = true
        failures = 0
        recognizer = SFSpeechRecognizer(locale: Self.german)
        sound.records = true
        watch = Task { [weak self] in
            while !Task.isCancelled {
                try? await Task.sleep(for: .milliseconds(150))
                guard !Task.isCancelled else { return }
                self?.check()
            }
        }
        settle()
    }

    /// The player tries it once more
    func forgetProblem() { problem = nil }

    /// Closes the microphone and gives the sound back to a session that only plays
    func stop() {
        guard started else { return }
        started = false
        watch?.cancel()
        close(for: 0)
        sound.records = false
    }

    // MARK: Permission

    enum Refusal: String {
        case german = "kein Deutsch ohne Netz", speech = "Spracherkennung nicht erlaubt", microphone = "Mikrofon nicht erlaubt"

        var text: String {
            switch self {
            case .german: "Dieses iPhone kann Deutsch nicht ohne Netz erkennen. Schalte in den iOS-Einstellungen unter Allgemein, Tastatur die Diktierfunktion für Deutsch ein und versuch es später noch einmal."
            case .speech: "Du hast die Spracherkennung nicht erlaubt. In den iOS-Einstellungen kannst du das ändern."
            case .microphone: "Du hast das Mikrofon nicht erlaubt. In den iOS-Einstellungen kannst du das ändern."
            }
        }
    }

    /// What is in the way, without asking anybody. A permission nobody has been asked for is missing, too.
    static var refusal: Refusal? {
        guard knowsGerman else { return .german }
        guard SFSpeechRecognizer.authorizationStatus() == .authorized else { return .speech }
        return AVAudioApplication.shared.recordPermission == .granted ? nil : .microphone
    }

    private static var knowsGerman: Bool { SFSpeechRecognizer(locale: german)?.supportsOnDeviceRecognition == true }

    /// Asks the player. Only for the switch in the settings.
    static func ask() async -> Refusal? {
        // Right after the start the system may not know it yet. Without it there must be no question that leads nowhere.
        for _ in 0..<5 where !knowsGerman { try? await Task.sleep(for: .seconds(0.4)) }
        guard knowsGerman else { return .german }
        guard await speechAllowed() else { return .speech }
        return await AVAudioApplication.requestRecordPermission() ? nil : .microphone
    }

    /// The answer comes on any thread, so the closure must not belong to the main one
    private nonisolated static func speechAllowed() async -> Bool {
        await withCheckedContinuation { answer in SFSpeechRecognizer.requestAuthorization { answer.resume(returning: $0 == .authorized) } }
    }

    // MARK: Open and closed

    private func pause(_ on: Bool, _ why: Own) {
        if on { busy.insert(why) } else { busy.remove(why) }
        if busy.isEmpty { quietUntil = max(quietUntil, CACurrentMediaTime() + Time.echo) }
        settle()
    }

    /// The microphone stays open during the few seconds in which the app sounds, but what it hears is thrown away:
    /// closing it would change the output in the middle of a tone.
    private func settle() {
        guard started, sound.isAwake else { return close(for: 0) }
        guard busy.isEmpty, CACurrentMediaTime() >= quietUntil else { return forget() }
        guard !awaited.isEmpty else { return close(for: 0) } // `check` comes back here when it has been quiet
        guard turn == nil else { return }
        guard let recognizer, recognizer.isAvailable, recognizer.supportsOnDeviceRecognition else { return fail("kein Deutsch ohne Netz") }
        if ear == nil { open() }
        if ear != nil { listen(recognizer) }
    }

    private func open() {
        guard sound.prepare(), let new = Ear() else { return fail("kein Mikrofon") }
        ear = new
        opened = CACurrentMediaTime()
        Recorder.shared.note(.sound, "Mikrofon offen")
    }

    private func close(for seconds: Double) {
        forget()
        quietUntil = max(quietUntil, CACurrentMediaTime() + seconds)
        guard let ear else { return }
        self.ear = nil
        ear.close()
        Recorder.shared.note(.sound, "Mikrofon zu")
    }

    /// Now and then that is a change of headphones. When it happens again and again, opening the microphone is the reason.
    private func lost() { CACurrentMediaTime() - opened < 3 ? fail("Mikrofon bricht ab") : close(for: 0.5) }

    private func fail(_ why: String) {
        failures += 1
        if failures == 3 {
            problem = "Sprachbefehle gehen gerade nicht (\(why))."
            Recorder.shared.note(.problem, "Sprachbefehle gehen nicht: \(why)")
        }
        close(for: failures < 3 ? 0.5 : Time.retry)
    }

    // MARK: Listening

    private func listen(_ recognizer: SFSpeechRecognizer) {
        let request = SFSpeechAudioBufferRecognitionRequest()
        request.requiresOnDeviceRecognition = true
        request.shouldReportPartialResults = true
        request.addsPunctuation = false
        // Single words: the whole phrase as a hint turned "kein neues Muster" into "neues Muster"
        request.contextualStrings = ["Merken", "Muster"]
        let new = Turn(request)
        turn = new
        if !isListening { isListening = true }
        ear?.feed(request)
        new.task = Self.task(recognizer, request) { [weak self, weak new] in
            guard let self, let new else { return }
            self.take($0, for: new)
        }
    }

    private enum News: Sendable {
        case text(String), final([HeardWord]), failed(Int)
    }

    /// Outside the main actor, because the recogniser calls back from wherever it likes
    private nonisolated static func task(_ recognizer: SFSpeechRecognizer, _ request: SFSpeechRecognitionRequest,
                                         _ then: @escaping @MainActor (News) -> Void) -> SFSpeechRecognitionTask {
        recognizer.recognitionTask(with: request) { result, error in
            let news: News
            if let result, result.isFinal {
                news = .final(result.bestTranscription.segments.map { HeardWord($0.substring, confidence: Double($0.confidence), at: $0.timestamp, duration: $0.duration) })
            } else if let error { news = .failed((error as NSError).code) }
            else if let result { news = .text(result.bestTranscription.formattedString) }
            else { return }
            DispatchQueue.main.async { MainActor.assumeIsolated { then(news) } }
        }
    }

    private func take(_ news: News, for from: Turn) {
        guard from === turn || from === asked else { return }
        switch news {
        case .text(let text):
            guard text != from.text else { return }
            works()
            (from.text, from.changed) = (text, CACurrentMediaTime())
            from.hope = mayEndInCommand(text)
        case .final(let words):
            works()
            drop(from)
            if let heard = command(in: words) { obey(heard) } else { settle() }
        case .failed(let code):
            // Usually only that nobody has said anything
            let atOnce = from === turn && CACurrentMediaTime() - from.begun < 1
            drop(from)
            if atOnce { fail("Fehler \(code)") }
        }
    }

    private func works() {
        failures = 0
        if problem != nil { problem = nil }
    }

    private func obey(_ heard: HeardCommand) {
        let wanted = awaited.contains(heard.command), counts = heard.counts && wanted
        Recorder.shared.note(.tap, "Sprachbefehl \(counts ? "" : wanted ? "zu unsicher: " : "passt gerade nicht: ")\(heard.command.name)",
                             ["confidence": .number(heard.confidence, digits: 2), "counts": .flag(counts)])
        guard counts else { return settle() }
        forget() // what has been said meanwhile belongs to the time before
        quietUntil = CACurrentMediaTime() + Time.echo
        onCommand?(heard.command)
    }

    /// Several times a second
    private func check() {
        let now = CACurrentMediaTime()
        if let ear, !ear.engine.isRunning { lost() }
        if let asked, now - (asked.ended ?? now) > Time.answer { drop(asked) }
        if let turn {
            let quiet = now - turn.changed
            if let hope = turn.hope, asked == nil {
                // The confidence comes only with the final text, so the recording has to end first
                if quiet > hope.silence { finish(turn) }
            } else if turn.text.isEmpty ? now - turn.begun > Time.longest : quiet > Time.forget || now - turn.begun > Time.longest {
                drop(turn)
            }
        }
        settle()
    }

    private func finish(_ old: Turn) {
        old.ended = CACurrentMediaTime()
        ear?.feed(nil)
        old.request.endAudio()
        asked = old
        turn = nil
    }

    private func drop(_ old: Turn) {
        if old === turn {
            ear?.feed(nil)
            turn = nil
        }
        if old === asked { asked = nil }
        old.task?.cancel()
    }

    private func forget() {
        if let turn { drop(turn) }
        if let asked { drop(asked) }
        if isListening { isListening = false } // even the same value would draw the screen anew
    }
}

extension VoiceCommand {
    /// As it is said and as it stands in the log
    var name: String {
        switch self {
        case .remember: "Merken"
        case .newPattern: "Neues Muster"
        case .again: "Noch mal"
        }
    }
}

/// The microphone, with an engine of its own so that the tones do not notice it. Its buffers come on a thread of the
/// audio system and go nowhere but to the present request.
private final class Ear: @unchecked Sendable {
    let engine = AVAudioEngine()
    private let lock = NSLock()
    private var request: SFSpeechAudioBufferRecognitionRequest?

    /// nil if there is no microphone
    init?() {
        let input = engine.inputNode, format = input.outputFormat(forBus: 0)
        guard format.sampleRate > 0, format.channelCount > 0 else { return nil }
        input.installTap(onBus: 0, bufferSize: 2048, format: format) { [weak self] buffer, _ in
            guard let self else { return }
            lock.withLock { self.request }?.append(buffer)
        }
        engine.prepare()
        do { try engine.start() } catch {
            input.removeTap(onBus: 0)
            return nil
        }
    }

    func feed(_ request: SFSpeechAudioBufferRecognitionRequest?) { lock.withLock { self.request = request } }

    func close() {
        feed(nil)
        engine.inputNode.removeTap(onBus: 0)
        engine.stop()
    }
}
