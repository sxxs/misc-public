import AVFoundation
import Observation
import QuartzCore
import RadarGame
import RadarTypes
import RadarVision
import SwiftUI

@MainActor @Observable
final class AppModel {
    enum Screen { case start, play }

    /// Pieces the app has just understood, shown for a moment
    struct Marks {
        struct Place { var color: PieceColor; var x, y: Double }
        var places: [Place]
        var begun: Double
    }

    /// The judgement that is being played
    struct Playing {
        var score: Score
        var items: [Verdict.Item]
        /// s in the score when the closing notes begin; nil if the round is not won
        var finale: Double?
    }

    struct Sweep: Equatable {
        var on = false
        var since = 0.0, from = 0.0
        func level(_ now: Double) -> Double {
            on ? min(1, from + (now - since) / 0.25) : max(0, from - (now - since) / 0.8)
        }
    }

    private(set) var screen = Screen.start
    private(set) var isDemo = Launch.demo

    // What the player sees. Changes only when it really changes, so that the text is not laid out for every picture.
    private(set) var phase = Phase.corners
    private(set) var title = ""
    private(set) var hint = ""
    private(set) var canTap = false
    private(set) var wantsStore = false
    private(set) var tracking = Tracking.normal
    /// The camera as a whole does not work
    private(set) var trouble: String?
    private(set) var learnedColors = false
    private(set) var celebrating = false

    // Changes with every picture
    private(set) var now = RadarSnapshot()
    private(set) var pictureSize = CGSize(width: 960, height: 720)
    private(set) var quarterTurns = 1

    private(set) var marks: Marks?
    private(set) var playing: Playing?
    private(set) var sweep = Sweep()
    /// Something on the sheet moves by itself, so the overlay has to be drawn all the time
    private(set) var animating = false

    var showsDiagnosis = false {
        didSet {
            worker?.look(always: showsDiagnosis)
            telemetry = now
        }
    }
    /// `now`, a few times per second: numbers that change faster cannot be read
    private(set) var telemetry = RadarSnapshot()
    private(set) var log: [String] = []
    var settings = Knob.load() {
        didSet {
            guard settings != oldValue else { return }
            Knob.save(settings)
            worker?.use(settings)
        }
    }

    let corners = CornerDesk()
    let sound = SoundPlayer()
    let speaker = Speaker()

    private(set) var source: FrameSource?
    @ObservationIgnored private var worker: RadarWorker?
    @ObservationIgnored private var director: Task<Void, Never>?
    @ObservationIgnored private var generation = 0
    @ObservationIgnored private var drawUntil = 0.0
    @ObservationIgnored private var drawing: Task<Void, Never>?
    @ObservationIgnored private var toldAt = 0.0
    @ObservationIgnored private var asleep = false

    static var hasCamera: Bool { ARFrameSource.isSupported }

    init() {
        speaker.prepare()
    }

    // MARK: Start and end

    func start(demo: Bool = false) {
        isDemo = demo || Launch.demo || !Self.hasCamera
        let quiet = Launch.snapshots != nil
        sound.silent = quiet
        speaker.silent = quiet
        sound.prepare()

        let source: FrameSource = isDemo ? DemoFrameSource() : ARFrameSource()
        let worker = RadarWorker(settings: settings) { [weak self] snapshot, effects in
            DispatchQueue.main.async { MainActor.assumeIsolated { self?.take(snapshot, effects) } }
        }
        source.onFrame = { [weak worker] in worker?.take($0) }
        source.onTrouble = { [weak self] text in
            guard let self, trouble != text else { return }
            trouble = text
            write(text.map { "Kamera: \($0)" } ?? "Kamera wieder da")
        }
        source.onWorldLost = { [weak self] in
            // Corners that were set but not confirmed belong to the old world, too
            guard let self, phase != .corners || corners.fit != nil || corners.still != nil else { return }
            write("Lage verloren, das Blatt muss neu gesetzt werden")
            searchSheet()
            corners.notice = "Das iPhone hat die Stelle verloren."
        }
        self.source = source
        self.worker = worker
        worker.look(always: showsDiagnosis)
        screen = .play
        source.start()
        write("Start\(isDemo ? " der Demo" : ""), Version \(Self.version)")
        for fact in source.facts { write(fact) }
        searchSheet()
        if let demo = source as? DemoFrameSource {
            director = Task { [weak self] in
                guard let self else { return }
                await Director(model: self, stage: demo).run()
            }
        }
    }

    func leave() {
        director?.cancel()
        corners.end()
        source?.onFrame = nil
        source?.onTrouble = nil
        source?.onWorldLost = nil
        source?.pause()
        source = nil
        worker = nil
        sound.stop()
        speaker.stop()
        generation += 1
        now = RadarSnapshot()
        phase = .corners
        marks = nil
        playing = nil
        celebrating = false
        sweep = Sweep()
        trouble = nil
        tracking = .normal
        showsDiagnosis = false
        screen = .start
    }

    func background() {
        source?.pause()
        if source != nil { sound.sleep() }
        asleep = true
    }

    func foreground() {
        guard asleep else { return } // the control centre alone does not stop the camera
        asleep = false
        guard let source else { return }
        source.start()
        sound.wake()
    }

    // MARK: Buttons

    /// Back to the corners
    func searchSheet() {
        guard let worker, let source else { return }
        generation += 1
        worker.forgetSheet(generation: generation)
        phase = .corners
        marks = nil
        playing = nil
        celebrating = false
        corners.begin(worker: worker, source: source)
    }

    var canPlace: Bool { corners.fit != nil && corners.dragging == nil && (corners.still != nil || tracking == .normal) }

    func placeSheet() {
        guard canPlace, let fit = corners.fit, let worker else { return }
        let size = fit.sheet.size, camera = corners.still?.frame.camera ?? now.camera
        var line = "Blatt \(german(size.width)) × \(german(size.depth)) cm, \(corners.still == nil ? "selbst gefunden" : "von Hand"), Fehler \(german(fit.error)) px"
        if let camera {
            let view = SheetView(sheet: fit.sheet, camera: camera)
            line += ", Kamera \(german(view.cameraOnSheet.z, 0)) cm hoch, Blick \(german(view.angle, 0))° steil"
        }
        write(line)
        generation += 1
        // The words of the next step at once, not only when the worker answers
        var next = Game(settings: settings)
        _ = next.sheetPlaced(now: 0)
        phase = next.phase
        title = next.title
        hint = next.hint
        worker.place(fit.sheet, generation: generation)
        corners.end()
    }

    func learnAgain() { worker?.learnAgain() }
    func newPattern() { worker?.newPattern() }
    func tap() { worker?.tap() }

    func touchCorner(_ p: Vec2, reach: Double) { corners.touch(p, reach: reach, frame: worker?.latest) }

    // MARK: News from the worker

    private func take(_ new: RadarSnapshot, _ effects: [Effect]) {
        guard screen == .play, new.generation == generation else { return }
        let before = phase, clock = CACurrentMediaTime()
        now = new
        corners.lastCamera = new.camera
        if let camera = new.camera {
            set(\.pictureSize, CGSize(width: camera.width, height: camera.height))
        }
        if let source {
            set(\.quarterTurns, source.quarterTurns)
            corners.quarterTurns = source.quarterTurns
        }
        set(\.phase, new.phase)
        set(\.tracking, new.tracking)
        set(\.canTap, new.canTap)
        set(\.wantsStore, new.wantsStore)
        set(\.learnedColors, new.learned != nil)
        if showsDiagnosis, clock - toldAt > 0.25 {
            toldAt = clock
            telemetry = new
        }

        if new.measuring != sweep.on {
            sweep = Sweep(on: new.measuring, since: clock, from: sweep.level(clock))
            animate(until: clock + 1)
        }
        if before == .colors, new.phase == .pattern, let learned = new.learned {
            show(new.live?.pieces.compactMap { p in
                learned.min { hueGap($0.hue, p.hue) < hueGap($1.hue, p.hue) }.map { .init(color: $0.color, x: p.x, y: p.y) }
            } ?? [], clock)
        } else if before != .clearing, new.phase == .clearing, let pattern = new.pattern {
            show(pattern.compactMap { p in p.color.map { .init(color: $0, x: p.x, y: p.y) } }, clock)
        } else if new.phase == .rebuild || new.wantsStore, marks != nil {
            marks = nil // from here on they would give the pattern away
        }

        for effect in effects {
            switch effect {
            case .play(let score): play(score, new.verdict, clock)
            case .speak(let text): speaker.say(text)
            case .log(let text): write(text)
            case .holdLook(let hold): source?.holdLook(hold)
            }
        }
        // after the effects: a round that is won changes the title
        set(\.title, new.title)
        set(\.hint, new.hint)
    }

    private func set<T: Equatable>(_ path: ReferenceWritableKeyPath<AppModel, T>, _ value: T) {
        if self[keyPath: path] != value { self[keyPath: path] = value }
    }

    private func hueGap(_ a: Double, _ b: Double) -> Double {
        let d = abs(a - b).truncatingRemainder(dividingBy: 360)
        return min(d, 360 - d)
    }

    static let marksTime = 2.6

    private func show(_ places: [Marks.Place], _ clock: Double) {
        guard !places.isEmpty else { return }
        marks = Marks(places: places, begun: clock)
        animate(until: clock + Self.marksTime)
    }

    private func play(_ score: Score, _ verdict: Verdict?, _ clock: Double) {
        sound.play(score)
        guard let verdict, score.sounds.contains(where: { $0.piece != nil }) else {
            playing = nil
            return
        }
        let finale = verdict.won ? score.sounds.first { $0.piece == nil }?.at : nil
        playing = Playing(score: score, items: verdict.items, finale: finale)
        animate(until: clock + score.total + (finale == nil ? 0.8 : 1.8))
        guard let finale else { return }
        Task { [weak self] in
            try? await Task.sleep(for: .seconds(finale))
            guard let self, playing?.score == score else { return }
            celebrating = true
            try? await Task.sleep(for: .seconds(score.total - finale + 2.2))
            if playing == nil || playing?.score == score { celebrating = false }
        }
    }

    /// Draws at full rate until then, afterwards only when a picture arrives
    private func animate(until end: Double) {
        drawUntil = max(drawUntil, end)
        set(\.animating, true)
        drawing?.cancel()
        drawing = Task { [weak self] in
            while let self, !Task.isCancelled {
                let left = drawUntil - CACurrentMediaTime()
                if left <= 0, !sweep.on { break }
                try? await Task.sleep(for: .seconds(max(0.1, left)))
            }
            guard let self, !Task.isCancelled else { return }
            animating = false
            marks = nil
            playing = nil
        }
    }

    // MARK: Diagnosis

    static let version = Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "?"

    private static let hour: DateFormatter = {
        let f = DateFormatter()
        f.locale = Locale(identifier: "de_DE")
        f.dateFormat = "HH:mm:ss"
        return f
    }()

    func write(_ text: String) {
        log.append("\(Self.hour.string(from: Date())) \(text)")
        if log.count > 400 { log.removeFirst(log.count - 400) }
    }

    /// Everything somebody needs who was not there
    var report: String {
        (["Würfelradar \(Self.version)"] + (source?.facts ?? []) + ["Ton \(sound.state)",
            Knob.all.map { "\($0.id) \(german(settings[keyPath: $0.path], $0.digits))" }.joined(separator: ", ")] + log).joined(separator: "\n")
    }

    /// Writes the present picture into a file that can be shared. It has no metadata.
    func photo() async -> URL? {
        guard let data = await source?.photo() else {
            write("Bild speichern geht nicht")
            return nil
        }
        let f = DateFormatter()
        f.locale = Locale(identifier: "en_US_POSIX")
        f.dateFormat = "yyyy-MM-dd-HH-mm-ss"
        let url = FileManager.default.temporaryDirectory.appendingPathComponent("wuerfelradar-\(f.string(from: Date())).jpg")
        guard (try? data.write(to: url)) != nil else { return nil }
        write("Bild \(url.lastPathComponent), \(now.live.map { "sehe \($0.pieces.count) Teile" } ?? "nicht ausgewertet")")
        return url
    }
}
