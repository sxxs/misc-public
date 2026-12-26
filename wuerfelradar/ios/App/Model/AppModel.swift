import AVFoundation
import Observation
import QuartzCore
import RadarGame
import RadarLog
import RadarTypes
import RadarVision
import SwiftUI

@MainActor @Observable
final class AppModel {
    enum Screen { case start, play }

    /// What lies over the start or over the game
    enum Page: Hashable {
        /// `first`: opened by itself before the very first game, which begins afterwards
        case howTo(first: Bool)
        case settings, tuning, sessions, report
        case course(SessionInfo)
    }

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
        /// Said when the tones are over
        var words = ""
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
    private(set) var canRepeat = false
    /// Something seems to lie on the table that the app is about to learn, and nobody but the player knows better
    private(set) var asksIfEmpty = false
    private(set) var wantsStore = false
    private(set) var tracking = Tracking.normal
    /// The camera as a whole does not work
    private(set) var trouble: String?
    private(set) var learnedColors = false
    private(set) var celebrating = false
    /// Setting the sheet anew does not end the round
    private(set) var keepsPattern = false
    /// The player has just been told to set the sheet anew
    private(set) var asksForSheet = false

    private(set) var pages: [Page] = []
    /// The menu of the running game is open
    private(set) var menuOpen = false
    /// While something lies over the game it gets no pictures and plays nothing
    var paused: Bool { screen == .play && (menuOpen || !pages.isEmpty) }
    /// 0 far, 1 near, 2 hit: which part of the sample is sounding
    private(set) var sampling: Int?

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
            guard showsDiagnosis != oldValue else { return }
            worker?.look(always: showsDiagnosis)
            telemetry = now
            Recorder.shared.note(.tap, showsDiagnosis ? "Diagnose offen" : "Diagnose zu")
        }
    }
    /// `now`, a few times per second: numbers that change faster cannot be read
    private(set) var telemetry = RadarSnapshot()
    let preferences: Preferences
    var settings: Settings { preferences.settings }

    let corners = CornerDesk()
    let sound = SoundPlayer()
    let speaker = Speaker()
    let listener: Listener

    private(set) var source: FrameSource?
    @ObservationIgnored private var worker: RadarWorker?
    @ObservationIgnored private var director: Task<Void, Never>?
    @ObservationIgnored private var generation = 0
    @ObservationIgnored private var drawUntil = 0.0
    @ObservationIgnored private var drawing: Task<Void, Never>?
    @ObservationIgnored private var toldAt = 0.0
    @ObservationIgnored private var asleep = false

    @ObservationIgnored private let gate = Gate()
    @ObservationIgnored private var held = false
    /// News that came after the menu had opened
    @ObservationIgnored private var late: [(RadarSnapshot, [Effect])] = []
    /// A judgement that the menu cut off, heard again from its beginning afterwards
    @ObservationIgnored private var interrupted: Playing?
    /// The settings when the menu was opened
    @ObservationIgnored private var heldSettings = Settings()
    @ObservationIgnored private var speech: Task<Void, Never>?
    @ObservationIgnored private var sample: Task<Void, Never>?
    /// The game would like exposure and white balance to be held
    @ObservationIgnored private var wantsHold = false
    @ObservationIgnored private var lastField: Field?
    /// ARKit has begun anew since `lastField` was set
    @ObservationIgnored private var worldLost = false
    @ObservationIgnored private var roundPhase = Phase.rebuild
    @ObservationIgnored private var toldFacts = false

    static var hasCamera: Bool { ARFrameSource.isSupported }

    init() {
        #if DEBUG
        preferences = Launch.snapshots == nil ? Preferences() : Preferences(store: Snapshots.store())
        #else
        preferences = Preferences()
        #endif
        if Launch.paper { preferences.kind = .paper }
        listener = Listener(sound: sound, speaker: speaker)
        listener.onCommand = { [weak self] in self?.obey($0) }
        speaker.prepare()
        sound.silent = Launch.snapshots != nil
        speaker.silent = Launch.snapshots != nil
        applyVolume()
        preferences.onChange = { [weak self] in self?.apply($0) }
    }

    // MARK: Pages

    func open(_ page: Page) {
        pages.append(page)
        cover()
    }

    func back() {
        guard let page = pages.popLast() else { return }
        endSample()
        if page == .howTo(first: true) {
            preferences.knowsHow = true
            start()
        }
        cover()
    }

    /// Leaves the picture story without starting the game
    func close() {
        endSample()
        _ = pages.popLast()
        cover()
    }

    func openMenu() {
        guard screen == .play, !menuOpen else { return }
        Recorder.shared.note(.tap, "Knopf: Menü", ["phase": .text("\(phase)")])
        // Whoever builds does not look at the screen and has to hear that nothing is measured now
        let busy = phase == .rebuild || phase == .clearing || wantsStore
        menuOpen = true
        cover()
        if busy { say("Pause.") }
    }

    /// Back to the game, and then what was chosen. A judgement that was cut off comes back if the round `goesOn` as it was.
    func closeMenu(goesOn: Bool = false, _ then: (() -> Void)? = nil) {
        if then != nil, !goesOn { interrupted = nil }
        pages = []
        menuOpen = false
        cover()
        then?()
    }

    private func cover() {
        guard paused != held else { return }
        held = paused
        held ? hold() : goOn()
    }

    private func hold() {
        // Whoever opens the menu may be about to report something: the seconds before it are written down now, not when
        // the report is finished
        Recorder.shared.note(.app, "Spiel hält an", ["phase": .text("\(phase)"), "history": true])
        gate.isOpen = false
        source?.idle(true)
        heldSettings = settings
        corners.waits = true
        speech?.cancel()
        speaker.stop()
        if let playing, (sound.elapsed ?? .infinity) < playing.score.total - 0.3 { interrupted = playing }
        sound.stop()
        listener.stop()
        playing = nil
        celebrating = false
    }

    private func goOn() {
        Recorder.shared.note(.app, "Spiel geht weiter")
        endSample()
        speaker.stop()
        worker?.goOn(pieces: preferences.pieces.fixed)
        gate.isOpen = true
        source?.idle(false)
        corners.waits = false
        listen()
        sound.wake() // the app may have been in the background while the menu was open
        // With another accuracy the game judges the copy anew, so the old judgement would only confuse
        if phase == .rebuild, !settings.judgesLike(heldSettings) { interrupted = nil }
        if let interrupted { play(interrupted, CACurrentMediaTime()) }
        interrupted = nil
        let news = late
        late = []
        for (snapshot, effects) in news { take(snapshot, effects) }
    }

    // MARK: Preferences

    private func applyVolume() {
        sound.volume = preferences.volume
        speaker.volume = preferences.volume
    }

    private func apply(_ change: Preferences.Change) {
        func note(_ text: String, _ on: Bool) { Recorder.shared.note(.setting, "\(text): \(on ? "an" : "aus")", ["settings": .group(preferences.data)]) }
        switch change {
        case .settings: worker?.use(settings) // the recorder hears of it from the worker
        case .volume: applyVolume()
        case .speech:
            if !preferences.speaks { speaker.stop() }
            note("Ansagen", preferences.speaks)
        case .look:
            source?.holdLook(wantsHold && preferences.holdsLook)
            note("Belichtung festhalten", preferences.holdsLook)
        case .lidar:
            gate.usesDepth = preferences.usesLidar
            note("Hand mit LiDAR erkennen", preferences.usesLidar)
        case .sweep: note("Suchstrahl", preferences.showsSweep)
        case .pictures: note("Bilder mitschreiben", preferences.keepsPictures)
        }
    }

    /// When the finger has left the slider
    func noteVolume() {
        Recorder.shared.note(.setting, "Lautstärke: \(Int((preferences.volume * 100).rounded())) %", ["volume": .number(preferences.volume, digits: 2)])
    }

    func resetPreferences() {
        let volume = preferences.volume
        preferences.reset()
        if volume != preferences.volume { noteVolume() }
        // A waiting round needs the field it was laid in
        if phase == .corners, corners.kept == nil, corners.kind != preferences.kind { searchSheet() }
    }

    /// Far, near, hit, as loud as in the game
    func playSample() {
        sample?.cancel()
        let score = sampleScore(settings)
        sound.play(score)
        sample = Task { [weak self] in
            for i in 0..<3 {
                guard let at = score.sounds.first(where: { $0.piece == i })?.at else { continue }
                try? await Task.sleep(for: .seconds(max(0, at - (self?.sound.elapsed ?? at))))
                guard !Task.isCancelled else { return }
                self?.sampling = i
            }
            try? await Task.sleep(for: .seconds(max(0, score.total - (self?.sound.elapsed ?? 0))))
            guard !Task.isCancelled else { return }
            self?.endSample()
        }
    }

    private func endSample() {
        guard sample != nil else { return }
        sample?.cancel()
        sample = nil
        sampling = nil
        sound.stop()
    }

    // MARK: Start and end

    func start(demo: Bool = false) {
        isDemo = demo || Launch.demo || !Self.hasCamera
        if !isDemo, !preferences.knowsHow { return open(.howTo(first: true)) }
        listen()
        sound.prepare()

        let source: FrameSource = isDemo ? DemoFrameSource(kind: preferences.kind) : ARFrameSource()
        let worker = RadarWorker(settings: settings, pieces: preferences.pieces.fixed) { [weak self] snapshot, effects in
            DispatchQueue.main.async { MainActor.assumeIsolated { self?.take(snapshot, effects) } }
        }
        gate.isOpen = true
        gate.usesDepth = preferences.usesLidar
        source.onFrame = { [weak worker, gate] in
            if let frame = gate.pass($0) { worker?.take(frame) }
        }
        source.onTrouble = { [weak self] text in
            guard let self, trouble != text else { return }
            trouble = text // the source has told the recorder
        }
        source.onWorldLost = { [weak self] in
            guard let self else { return }
            worldLost = true
            corners.forgetPictures()
            // Corners that were set but not confirmed belong to the old world, too, and so does the field of a waiting round
            guard phase != .corners || corners.field != nil || corners.still != nil || corners.kept?.lost == false else { return }
            Recorder.shared.note(.sheet, "Feld muss neu gesetzt werden, ARKit hat neu begonnen")
            searchSheet()
            corners.notice = "Das iPhone hat die Stelle verloren."
        }
        self.source = source
        self.worker = worker
        worker.look(always: showsDiagnosis)
        screen = .play
        Recorder.shared.begin(facts: preferences.facts + [Self.display] + source.facts, demo: isDemo)
        toldFacts = false
        lastField = nil
        worldLost = false
        source.start()
        searchSheet()
        if let demo = source as? DemoFrameSource {
            director = Task { [weak self] in
                guard let self else { return }
                await Director(model: self, stage: demo).run()
            }
        }
    }

    /// How the phone is held, for the log
    private static func held(_ quarterTurns: Int) -> String { quarterTurns % 2 == 0 ? "iPhone quer" : "iPhone hochkant" }

    private static var display: String {
        let window = UIApplication.shared.connectedScenes.compactMap { ($0 as? UIWindowScene)?.windows.first }.first
        let size = window?.bounds.size ?? .zero, type = UIApplication.shared.preferredContentSizeCategory.rawValue
        return "Anzeige: \(Int(size.width)) × \(Int(size.height)), Schrift \(type.replacingOccurrences(of: "UICTContentSizeCategory", with: ""))"
            + ", VoiceOver \(UIAccessibility.isVoiceOverRunning ? "an" : "aus"), Bewegung reduzieren \(UIAccessibility.isReduceMotionEnabled ? "an" : "aus")"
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
        endSample()
        speech?.cancel()
        listener.awaited = []
        sound.stop()
        listener.stop()
        speaker.stop()
        Recorder.shared.end()
        generation += 1
        now = RadarSnapshot()
        (pages, menuOpen, held, late, interrupted) = ([], false, false, [], nil)
        corners.waits = false
        wantsHold = false
        keepsPattern = false
        asksForSheet = false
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
        if !paused { sound.wake() }
    }

    // MARK: Buttons

    private func listen() {
        if preferences.listens, !isDemo { listener.start() }
    }

    private func obey(_ command: VoiceCommand) {
        switch command {
        case .remember: if canTap { tap() }
        case .again: if phase == .rebuild { tap() }
        case .newPattern: if canStartPattern { newPattern() }
        }
    }

    /// What the corners are: marks on the table or paper
    func choose(_ kind: FieldKind) {
        // After a reset the running search may still be for the other kind
        guard kind != preferences.kind || (phase == .corners && kind != corners.kind) else { return }
        preferences.kind = kind
        if phase == .corners { searchSheet() }
    }

    /// Back to the corners. A running round waits and goes on afterwards, if the field still has the same shape.
    func searchSheet() {
        guard let worker, let source else { return }
        speech?.cancel()
        let kept = keepsPattern ? lastField.map { CornerDesk.Kept(field: $0, lost: worldLost) } : nil
        let kind = kept?.field.kind ?? preferences.kind
        if phase == .clearing || phase == .rebuild { roundPhase = phase }
        asksForSheet = false
        generation += 1
        (source as? DemoFrameSource)?.kind = kind
        worker.forgetSheet(generation: generation, kind: kind)
        phase = .corners
        marks = nil
        playing = nil
        celebrating = false
        corners.begin(worker: worker, source: source, kind: kind, kept: kept)
    }

    var canPlace: Bool { corners.field != nil && corners.dragging == nil && (corners.still != nil || tracking == .normal) }

    func placeSheet() {
        guard canPlace, let field = corners.field, let worker else { return }
        lastField = field
        worldLost = false
        generation += 1
        // The words of the next step at once, not only when the worker answers
        if corners.kept != nil, !corners.losesPattern {
            phase = roundPhase
            title = roundPhase == .rebuild ? "Nachbauen" : "Abräumen"
            hint = "Das Muster gilt noch."
        } else {
            var next = Game(settings: settings)
            next.kind = field.kind
            _ = next.sheetPlaced(now: 0, size: field.sheet.size)
            phase = next.phase
            title = next.title
            hint = next.hint
        }
        worker.place(field, generation: generation, error: corners.error, still: corners.still?.frame)
        corners.end()
    }

    func learnAgain() {
        speech?.cancel()
        worker?.learnAgain()
    }

    func newPattern() {
        speech?.cancel()
        worker?.newPattern()
        guard phase == .corners, let worker, let source else { return }
        // There is no round any more that the field would have to fit
        keepsPattern = false
        corners.begin(worker: worker, source: source, kind: preferences.kind)
    }

    var canLearnAgain: Bool { learnedColors && phase != .corners }
    var canStartPattern: Bool { phase == .corners ? keepsPattern : phase == .clearing || phase == .rebuild }

    /// What became of the last report, nil until the recorder has answered
    private(set) var reported: Recorder.Kept?

    /// Keeps the last picture, if it is wanted, and the seconds before it
    func report(_ choice: String, _ text: String, picture: Bool = true) {
        reported = nil
        worker?.problem(choice, words: text.trimmingCharacters(in: .whitespacesAndNewlines), picture: picture) { [weak self] kept in
            DispatchQueue.main.async { MainActor.assumeIsolated { self?.reported = kept } }
        }
    }

    func tap() { worker?.tap() }

    /// Nothing lies between the marks, whatever the app sees there
    func trustEmpty() { worker?.trustEmpty() }

    func touchCorner(_ p: Vec2, reach: Double) { corners.touch(p, reach: reach, frame: worker?.latest) }

    // MARK: News from the worker

    private func take(_ new: RadarSnapshot, _ effects: [Effect]) {
        guard screen == .play, new.generation == generation else { return }
        if held { return late.append((new, effects)) }
        let before = phase, clock = CACurrentMediaTime()
        now = new
        corners.lastCamera = new.camera
        corners.lastPlane = new.plane
        if let field = new.field { lastField = field } // it may have been corrected
        if let camera = new.camera {
            set(\.pictureSize, CGSize(width: camera.width, height: camera.height))
        }
        if let source {
            if quarterTurns != source.quarterTurns { Recorder.shared.note(.camera, Self.held(source.quarterTurns)) }
            set(\.quarterTurns, source.quarterTurns)
            corners.quarterTurns = source.quarterTurns
        }
        set(\.phase, new.phase)
        set(\.tracking, new.tracking)
        set(\.canTap, new.canTap)
        set(\.canRepeat, new.canRepeat)
        set(\.asksIfEmpty, new.phase == .empty && new.field?.kind == .table && new.live.map { !$0.raised && !($0.pieces.isEmpty && $0.odd.isEmpty) } ?? false)
        set(\.wantsStore, new.wantsStore)
        set(\.learnedColors, new.learned != nil)
        set(\.keepsPattern, new.keepsPattern)
        set(\.asksForSheet, new.asksForSheet)
        if !toldFacts, new.tracking == .normal, new.camera != nil {
            toldFacts = true // only a running camera knows all of them
            Recorder.shared.note(.camera, "Kamera läuft, \(Self.held(quarterTurns))", ["facts": .list((source?.facts ?? []).map(Value.text)), "sound": .text(sound.state)])
        }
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

        var sounding: Score?
        for effect in effects {
            switch effect {
            case .play(let score):
                sounding = score
                play(score, new.verdict, clock)
            case .speak(let text): say(text, after: sounding)
            case .log: break // the recorder has it from the worker
            case .holdLook(let hold):
                wantsHold = hold
                source?.holdLook(hold && preferences.holdsLook)
            }
        }
        // after the effects: a round that is won changes the title
        set(\.title, new.title)
        set(\.hint, new.hint)
        listener.awaited = switch phase {
        case .pattern: canTap ? [.remember] : []
        case .clearing: canTap ? [.remember, .newPattern] : [.newPattern]
        case .rebuild: new.verdict == nil ? [.newPattern] : [.again, .newPattern]
        default: []
        }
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
        speech?.cancel()
        guard let verdict, score.sounds.contains(where: { $0.piece != nil }) else {
            sound.play(score)
            playing = nil
            return
        }
        let finale = verdict.won ? score.sounds.first { $0.piece == nil }?.at : nil
        play(Playing(score: score, items: verdict.items, finale: finale), clock)
    }

    private func play(_ new: Playing, _ clock: Double) {
        let score = new.score
        speaker.stop()
        sound.play(score)
        playing = new
        animate(until: clock + score.total + (new.finale == nil ? 0.8 : 1.8))
        if !new.words.isEmpty { say(new.words, after: score) }
        guard let finale = new.finale else { return }
        Task { [weak self] in
            try? await Task.sleep(for: .seconds(finale))
            guard let self, playing?.score == score else { return }
            celebrating = true
            try? await Task.sleep(for: .seconds(score.total - finale + 2.2))
            if playing == nil || playing?.score == score { celebrating = false }
        }
    }

    /// Nothing waits for speech, but speech waits for the tones
    private func say(_ text: String, after score: Score? = nil) {
        guard preferences.speaks else { return }
        guard let score else { return speaker.say(text) }
        if playing?.score == score { playing?.words = text }
        speech?.cancel()
        speech = Task { [weak self] in
            try? await Task.sleep(for: .seconds(score.total))
            guard let self, !Task.isCancelled else { return }
            speaker.say(text)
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

    /// Writes the present picture into a file that can be shared. It has no metadata.
    func photo() async -> URL? {
        guard let data = await source?.photo() else {
            Recorder.shared.note(.error, "Bild speichern geht nicht")
            return nil
        }
        let f = DateFormatter()
        f.locale = Locale(identifier: "en_US_POSIX")
        f.dateFormat = "yyyy-MM-dd-HH-mm-ss"
        let url = ShareFolder.url.appendingPathComponent("wuerfelradar-\(f.string(from: Date())).jpg")
        do {
            try ShareFolder.anew()
            try data.write(to: url)
        } catch { return nil }
        Recorder.shared.note(.app, "Bild gespeichert: \(url.lastPathComponent)")
        return url
    }
}

/// Between the camera and the game. Its thread asks, the main thread decides.
private final class Gate: @unchecked Sendable {
    private let lock = NSLock()
    private var open = true, depth = true

    var isOpen: Bool {
        get { lock.withLock { open } }
        set { lock.withLock { open = newValue } }
    }
    var usesDepth: Bool {
        get { lock.withLock { depth } }
        set { lock.withLock { depth = newValue } }
    }

    func pass(_ frame: CameraFrame) -> CameraFrame? {
        lock.withLock {
            guard open else { return nil }
            guard !depth else { return frame }
            var frame = frame
            frame.depth = nil // the recognition then goes by the colour of skin, as on phones without LiDAR
            return frame
        }
    }
}
