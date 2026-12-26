import AVFoundation
import QuartzCore
import RadarGame
import RadarLog

/// Plays the scores of the game. Sound carries the game, so this survives calls, new headphones and a reset of the
/// media services, and it says how far the listener has heard: the rings in the picture follow that clock.
@MainActor
final class SoundPlayer {
    private static let rate = 48_000.0
    private var engine = AVAudioEngine()
    private var node = AVAudioPlayerNode()
    private let format = AVAudioFormat(standardFormatWithSampleRate: rate, channels: 1)!
    private var observers: [NSObjectProtocol] = []

    private var samples: [Float] = []
    /// Host time at which the present score began, and what had been played before the engine was restarted
    private var began: Double?
    private var skipped = 0.0
    private var latency = 0.0

    /// Why the engine rests. iOS does not say reliably that it has taken the sound away, and the engine may go on
    /// claiming to run. So it is stopped here, and everything is set up anew afterwards.
    private enum Rest { case interrupted, asleep }
    private var rests: Set<Rest> = []
    /// Host time of a score that nobody has heard to its end
    private var unheard: Double?
    /// s after which an old score only confuses
    private static let stale = 30.0

    /// For taking pictures on a computer where somebody else is working
    var silent = false { didSet { setVolume() } }
    /// 0 to 1, as the ear counts
    var volume = 1.0 { didSet { setVolume() } }
    /// The last problem, for the diagnosis
    private(set) var problem: String?
    /// The microphone will be needed. Set it while nothing sounds. Without it the session stays one that only plays, and
    /// the microphone cannot be opened.
    var records = false {
        didSet {
            guard records != oldValue, engine.isRunning else { return } // otherwise the next `prepare` does it
            engine.pause()
            prepare()
        }
    }
    /// Nothing has taken the sound away
    var isAwake: Bool { rests.isEmpty }
    /// A score begins to sound, or it has ended
    var onBusy: ((Bool) -> Void)?
    private var ending: Task<Void, Never>?

    var state: String {
        if let problem { return problem }
        return engine.isRunning ? "läuft, Verzögerung \(Int((latency * 1000).rounded())) ms" : "aus"
    }

    init() {
        wire()
        let center = NotificationCenter.default
        func watch(_ name: Notification.Name, _ then: @escaping @MainActor (Notification) -> Void) {
            observers.append(center.addObserver(forName: name, object: nil, queue: .main) { note in
                nonisolated(unsafe) let note = note
                MainActor.assumeIsolated { then(note) }
            })
        }
        watch(AVAudioSession.interruptionNotification) { [weak self] note in
            let raw = note.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt
            switch raw.flatMap(AVAudioSession.InterruptionType.init) {
            case .began:
                Recorder.shared.note(.sound, "Ton unterbrochen")
                self?.rest(.interrupted)
            case .ended:
                Recorder.shared.note(.sound, "Unterbrechung des Tons vorbei")
                self?.goOn(after: .interrupted)
            default: break
            }
        }
        // Headphones in or out: the engine has stopped by itself, the rest of the score goes to the new output
        watch(.AVAudioEngineConfigurationChange) { [weak self] note in
            guard let self, (note.object as? AVAudioEngine) === engine else { return }
            Recorder.shared.note(.sound, "Ausgabe des Tons hat sich geändert", Self.output)
            moveOn()
        }
        watch(AVAudioSession.mediaServicesWereResetNotification) { [weak self] _ in
            guard let self else { return }
            Recorder.shared.note(.problem, "iOS hat den Ton neu gestartet")
            engine = AVAudioEngine()
            node = AVAudioPlayerNode()
            wire()
            moveOn()
        }
    }

    /// Kind of the output and volume. The name of headphones often is that of a person and stays out.
    private static var output: [String: Value] {
        let session = AVAudioSession.sharedInstance()
        return ["output": .list(session.currentRoute.outputs.map { .text($0.portType.rawValue) }), "volume": .number(Double(session.outputVolume), digits: 2)]
    }

    private func failed(_ error: Error) {
        let code = (error as NSError).code, text = "Ton geht nicht (\(code))"
        problem = text
        Recorder.shared.note(.error, text, Self.output.merging(["domain": .text((error as NSError).domain)]) { $1 })
    }

    private func wire() {
        engine.attach(node)
        engine.connect(node, to: engine.mainMixerNode, format: format)
        setVolume()
    }

    private func setVolume() { engine.mainMixerNode.outputVolume = silent ? 0 : Float(volume * volume) }

    /// Makes the sound ready, so that the first beep does not come late
    @discardableResult
    func prepare() -> Bool {
        if engine.isRunning { return true }
        do {
            let session = AVAudioSession.sharedInstance()
            // Both sound with the silent switch on. While recording the sound would come from the earpiece. Headphones keep
            // their good sound because their microphone stays out: .allowBluetoothHFP would make a telephone of them.
            if records { try session.setCategory(.playAndRecord, mode: .default, options: [.defaultToSpeaker, .allowBluetoothA2DP, .allowAirPlay]) }
            else { try session.setCategory(.playback, mode: .default) }
            try session.setActive(true)
            engine.prepare()
            try engine.start()
            latency = session.outputLatency
            problem = nil
            Recorder.shared.note(.sound, records ? "Ton bereit, mit Mikrofon" : "Ton bereit", Self.output.merging(["latencyMs": .number(latency * 1000, digits: 0)]) { $1 })
            return true
        } catch {
            failed(error)
            return false
        }
    }

    func play(_ score: Score) {
        samples = synthesize(score, sampleRate: Self.rate)
        skipped = 0
        start()
        tell("Klang: \(score == .tick ? "weiter" : score == .unclear ? "unklar" : "\(score.sounds.count) Töne")", score.total)
    }

    /// `volume` is that of the phone, `appVolume` the slider in the settings: either can be the reason why nothing was heard
    private func tell(_ text: String, _ seconds: Double) {
        Recorder.shared.note(.sound, text, Self.output.merging([
            "seconds": .number(seconds, digits: 2), "plays": .flag(engine.isRunning && node.isPlaying), "silent": .flag(silent),
            "appVolume": .number(volume, digits: 2)]) { $1 })
    }

    func stop() {
        node.stop()
        engine.pause()
        began = nil
        unheard = nil
        rests = []
        samples = []
        busy(nil)
    }

    /// Until so many seconds from now, nil: no longer
    private func busy(_ seconds: Double?) {
        let was = ending != nil
        ending?.cancel()
        ending = nil
        guard let seconds else {
            if was { onBusy?(false) }
            return
        }
        if !was { onBusy?(true) }
        ending = Task { [weak self] in
            try? await Task.sleep(for: .seconds(seconds))
            guard let self, !Task.isCancelled else { return }
            ending = nil
            onBusy?(false)
        }
    }

    /// The app goes to the background
    func sleep() { rest(.asleep) }

    /// The app is in front again. The end of an interruption is not always reported, so this ends it as well.
    func wake() {
        rests.remove(.interrupted)
        goOn(after: .asleep)
    }

    private var length: Double { Double(samples.count) / Self.rate }

    private func rest(_ why: Rest) {
        let first = rests.isEmpty
        if first, let began, let heard = elapsed, heard < length - 0.3 { unheard = began }
        rests.insert(why)
        if first, unheard != nil { Recorder.shared.note(.sound, "Klang abgebrochen") }
        node.stop()
        engine.pause()
        busy(nil)
    }

    /// Half a score tells nothing, so it is played again from its beginning
    private func goOn(after why: Rest) {
        rests.remove(why)
        guard rests.isEmpty else { return }
        guard let since = unheard, CACurrentMediaTime() - since < Self.stale else {
            if unheard != nil { Recorder.shared.note(.sound, "Klang verfallen, älter als \(Int(Self.stale)) s") }
            unheard = nil
            prepare()
            return
        }
        skipped = 0
        start()
        tell("Klang noch einmal von vorn", length)
    }

    /// The output has changed: plays what is left of the score, if anything
    private func moveOn() {
        guard rests.isEmpty else { return }
        let heard = elapsed ?? .infinity
        guard prepare(), heard < length else { return }
        skipped = max(0, heard)
        start()
        tell("Klang geht auf der neuen Ausgabe weiter", length - skipped)
    }

    private func start() {
        // Without sound the rings still run
        busy(length - skipped + latency)
        began = CACurrentMediaTime() - skipped
        unheard = began
        let first = Int(skipped * Self.rate), count = samples.count - first
        guard prepare(), count > 0, let buffer = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: AVAudioFrameCount(count)),
              let channel = buffer.floatChannelData?[0] else { return }
        samples.withUnsafeBufferPointer { channel.update(from: $0.baseAddress! + first, count: count) }
        buffer.frameLength = AVAudioFrameCount(count)
        node.stop()
        node.scheduleBuffer(buffer, at: nil)
        guard engine.isRunning else { return } // playing on a stopped engine is an exception
        if #available(iOS 27, *) {
            // The engine can stop at any moment, for example when headphones come
            do { try node.playAudio() } catch { return failed(error) }
        } else { node.play() }
        unheard = nil
        rests = [] // it sounds, whatever has been reported
    }

    /// s of the present score that have reached the ear; nil before the first score
    var elapsed: Double? {
        guard let began else { return nil }
        let now = CACurrentMediaTime(), wall = now - began
        guard engine.isRunning, node.isPlaying, let render = node.lastRenderTime, render.isHostTimeValid, render.isSampleTimeValid,
              let played = node.playerTime(forNodeTime: render), played.sampleRate > 0 else { return wall }
        let heard = skipped + Double(played.sampleTime) / played.sampleRate + now - AVAudioTime.seconds(forHostTime: render.hostTime) - latency
        // Some outputs report nonsense while they start
        return abs(heard - wall) < 0.6 ? heard : wall
    }
}
