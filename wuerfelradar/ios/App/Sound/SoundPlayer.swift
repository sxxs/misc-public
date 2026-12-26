import AVFoundation
import QuartzCore
import RadarGame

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
    var silent = false { didSet { engine.mainMixerNode.outputVolume = silent ? 0 : 1 } }
    /// The last problem, for the diagnosis
    private(set) var problem: String?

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
            case .began: self?.rest(.interrupted)
            case .ended: self?.goOn(after: .interrupted)
            default: break
            }
        }
        // Headphones in or out: the engine has stopped by itself, the rest of the score goes to the new output
        watch(.AVAudioEngineConfigurationChange) { [weak self] note in
            guard let self, (note.object as? AVAudioEngine) === engine else { return }
            moveOn()
        }
        watch(AVAudioSession.mediaServicesWereResetNotification) { [weak self] _ in
            guard let self else { return }
            engine = AVAudioEngine()
            node = AVAudioPlayerNode()
            wire()
            moveOn()
        }
    }

    private func wire() {
        engine.attach(node)
        engine.connect(node, to: engine.mainMixerNode, format: format)
        engine.mainMixerNode.outputVolume = silent ? 0 : 1
    }

    /// Makes the sound ready, so that the first beep does not come late
    @discardableResult
    func prepare() -> Bool {
        if engine.isRunning { return true }
        do {
            let session = AVAudioSession.sharedInstance()
            try session.setCategory(.playback, mode: .default) // sounds with the silent switch on
            try session.setActive(true)
            engine.prepare()
            try engine.start()
            latency = session.outputLatency
            problem = nil
            return true
        } catch {
            problem = "Ton geht nicht (\((error as NSError).code))"
            return false
        }
    }

    func play(_ score: Score) {
        samples = synthesize(score, sampleRate: Self.rate)
        skipped = 0
        start()
    }

    func stop() {
        node.stop()
        engine.pause()
        began = nil
        unheard = nil
        rests = []
        samples = []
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
        if rests.isEmpty, let began, let heard = elapsed, heard < length - 0.3 { unheard = began }
        rests.insert(why)
        node.stop()
        engine.pause()
    }

    /// Half a score tells nothing, so it is played again from its beginning
    private func goOn(after why: Rest) {
        rests.remove(why)
        guard rests.isEmpty else { return }
        guard let since = unheard, CACurrentMediaTime() - since < Self.stale else {
            unheard = nil
            prepare()
            return
        }
        skipped = 0
        start()
    }

    /// The output has changed: plays what is left of the score, if anything
    private func moveOn() {
        guard rests.isEmpty else { return }
        let heard = elapsed ?? .infinity
        guard prepare(), heard < length else { return }
        skipped = max(0, heard)
        start()
    }

    private func start() {
        // Without sound the rings still run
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
            do { try node.playAudio() } catch {
                problem = "Ton geht nicht (\((error as NSError).code))"
                return
            }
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
