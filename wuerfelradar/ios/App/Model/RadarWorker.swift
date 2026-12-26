import Foundation
import QuartzCore
import RadarGame
import RadarLog
import RadarTypes
import RadarVision

/// Everything the screen needs to know after one picture or one command
struct RadarSnapshot: Sendable {
    /// Counts how often the sheet was set or given up. Older snapshots may still be on their way.
    var generation = 0
    var phase = Phase.corners
    var title = "", hint = ""
    /// A tap stores the pattern, or plays the last judgement once more
    var canTap = false, canRepeat = false
    var wantsStore = false, measuring = false
    var learned: [LearnedColor]?
    var pattern: [Piece]?
    var verdict: Verdict?
    var live: Sight?
    var round = 0, checks = 0
    /// Setting the sheet anew would not end the round; the player has been told to do it
    var keepsPattern = false, asksForSheet = false
    var motion = 0.0
    /// nil until the corners are set
    var view: SheetView?
    var field: Field?
    var camera: CameraPose?
    var plane: TablePlane?
    var tracking = Tracking.normal
    var hasDepth = false
    /// s for one picture
    var cost = 0.0
}

/// Runs the game on a queue of its own. Pictures are processed on the thread of the camera while it waits:
/// a slow picture makes the camera drop the next ones, so that nothing ever queues up.
final class RadarWorker: @unchecked Sendable {
    private let queue = DispatchQueue(label: "wuerfelradar.game", qos: .userInitiated)
    private let deliver: @Sendable (RadarSnapshot, [Effect]) -> Void

    // only on the queue
    private var game: Game
    private var field: Field?
    /// The field before this one: whether the waiting round fits depends on its corners, not only on its size
    private var before: Field?
    /// The empty table between the marks
    private var ground: TableLook?
    /// The player has said that nothing lies there, whatever it looks like
    private var trusted = false
    /// The colours were shown with pieces although the marks have some: those stay
    private var taught = false
    private var follower = FieldFollower()
    private var always = false
    private var generation = 0
    private var last = RadarSnapshot()
    private var clock = 0.0
    private let witness: Witness

    private let lock = NSLock()
    private var newest: CameraFrame?
    /// The picture that arrived last, for setting the corners
    var latest: CameraFrame? {
        lock.lock()
        defer { lock.unlock() }
        return newest
    }

    /// `deliver` is called on the queue of the worker, in order
    /// `pieces`: how many a pattern should have, nil if the number grows
    init(settings: Settings, pieces: Int?, deliver: @escaping @Sendable (RadarSnapshot, [Effect]) -> Void) {
        game = Game(settings: settings)
        game.fixedCount = pieces
        witness = Witness(settings: settings)
        self.deliver = deliver
    }

    /// From the queue of the camera, never from the main thread
    func take(_ frame: CameraFrame) {
        lock.lock()
        newest = frame
        lock.unlock()
        queue.sync { process(frame) }
    }

    private func process(_ frame: CameraFrame) {
        let begun = CACurrentMediaTime()
        clock = frame.time
        last.camera = frame.camera
        last.plane = frame.plane
        last.tracking = frame.tracking
        last.hasDepth = frame.depth != nil
        last.view = nil
        var effects: [Effect] = []
        let before = game
        var eyes: WatchedEyes?
        if let old = field {
            let steady = frame.tracking == .normal
            if steady { follow(frame) }
            let field = field ?? old, view = SheetView(sheet: field.sheet, camera: frame.camera)
            last.view = view
            let whole = view.sees(field, rim: game.settings.margin), trouble: String?
            switch frame.tracking {
            // What lies outside the picture cannot be judged. The rim that is ignored anyway may be cut off:
            // corners set by hand at the edge of the picture would otherwise stop the game for good.
            case .normal: trouble = whole ? nil : "Das \(field.kind.name) ist nicht ganz im Bild. Stell das iPhone zurecht oder richte das \(field.kind.name) neu aus."
            case .limited(let text), .unavailable(let text): trouble = text
            }
            if steady, whole { learn(frame, field, view) }
            let watched = WatchedEyes(FrameEyes(image: frame.image, depth: frame.depth, view: view, field: field, look: ground))
            eyes = watched
            effects = game.step(now: clock, eyes: watched, trackingTrouble: trouble, always: always)
        }
        last.cost = CACurrentMediaTime() - begun
        publish(effects)
        witness.saw(frame, eyes: eyes, before: before, after: game, effects: effects, cost: last.cost)
    }

    /// Before anything is measured the marks tell whether ARKit still has the right place
    private func follow(_ frame: CameraFrame) {
        guard let old = field, let new = follower.follow(old, image: frame.image, camera: frame.camera, look: ground, settings: game.settings,
                                                         resting: game.phase != .empty && game.measuring) else { return }
        field = new
        witness.followed(from: old, to: new)
    }

    /// While the field is empty the app learns what the bare table looks like: its grain, knots, a reflection. A piece that
    /// still lies there must not become a part of the table, so a picture counts only if it shows nothing, or if the player
    /// has said that there is nothing.
    private func learn(_ frame: CameraFrame, _ field: Field, _ view: SheetView) {
        guard field.kind == .table, game.phase == .empty, ground?.ready != true else { return }
        if !trusted {
            let seen = FrameEyes(image: frame.image, depth: frame.depth, view: view, field: field).look(colors: game.learned, settings: game.settings)
            guard seen.pieces.isEmpty, !seen.blocked else { return }
        }
        var new = ground ?? TableLook(field: field)
        new.add(frame.image, view: view, field: field)
        ground = new.pictures > 0 ? new : nil
    }

    private func publish(_ effects: [Effect]) {
        last.generation = generation
        last.phase = game.phase
        last.title = game.title
        last.hint = game.hint
        last.canTap = game.canTap
        last.canRepeat = game.canRepeat
        last.field = field
        last.wantsStore = game.wantsStore
        last.measuring = game.measuring
        last.learned = game.learned
        last.pattern = game.pattern
        last.verdict = game.verdict
        last.live = game.live
        last.round = game.round
        last.checks = game.checks
        last.keepsPattern = game.keepsPattern
        last.asksForSheet = game.asksForSheet
        last.motion = game.motion
        deliver(last, effects)
    }

    // MARK: Commands. The time is that of the last picture, because the game compares it with the pictures.

    /// `error` and `still`, the frozen picture if the corners were set by hand, are for the log only
    func place(_ new: Field, generation: Int, error: Double? = nil, still: CameraFrame? = nil) {
        queue.async { [self] in
            field = new
            self.generation = generation
            let state = game, fits = before.map { new.fits($0) }
            before = new
            follower = FieldFollower()
            game.kind = new.kind
            let effects = game.sheetPlaced(now: clock, size: new.sheet.size, learned: taught && game.learned != nil ? nil : new.learned, fits: fits)
            // What is known of the empty table stays good for a round that goes on, because pieces may lie there now
            if game.phase == .empty { emptied() }
            publish(effects)
            witness.placed(new, error: error, still: still, before: state, after: game, effects: effects)
        }
    }

    private func emptied() {
        ground = nil
        trusted = false
    }

    /// `kind`: what the player is about to use as corners
    func forgetSheet(generation: Int, kind: FieldKind) {
        queue.async { [self] in
            field = nil
            self.generation = generation
            last.view = nil
            command(.app, "\(kind.name) wird gesucht") {
                $0.kind = kind
                return $0.forgetSheet(now: clock)
            }
        }
    }

    /// The player says that nothing lies between the marks, although the app sees something: then it belongs to the table
    func trustEmpty() {
        queue.async { [self] in
            guard game.phase == .empty else { return }
            emptied()
            trusted = true
            command(.tap, "Knopf: Ist leer") { _ in [] }
        }
    }

    private func command(_ kind: Entry.Kind, _ text: String, _ run: (inout Game) -> [Effect]) {
        let before = game, effects = run(&game)
        publish(effects)
        witness.did(kind, text, before: before, after: game, effects: effects)
    }

    func learnAgain() {
        queue.async { [self] in
            taught = true
            command(.tap, "Knopf: Farben neu lernen") { $0.learnAgain(now: clock) }
            if game.phase == .empty { emptied() }
        }
    }
    func newPattern() { queue.async { [self] in command(.tap, "Knopf: neues Muster") { $0.newPattern(now: clock) } } }
    func tap() {
        queue.async { [self] in
            let before = game, effects = game.tap(now: clock)
            publish(effects)
            witness.tapped(before: before, after: game, effects: effects)
        }
    }
    func use(_ settings: Settings) {
        queue.async { [self] in
            game.settings = settings
            queue.asyncAfter(deadline: .now() + 1, execute: witness.changed(to: settings))
        }
    }
    /// Somebody says that something is wrong: keeps the picture the game saw last and the seconds before it
    func problem(_ choice: String, words: String, picture: Bool, then: @escaping @Sendable (Recorder.Kept) -> Void) {
        queue.async { [self] in witness.reported(choice, words: words, picture: picture, game: game, then: then) }
    }
    /// Before pictures come again after the menu
    func goOn(pieces: Int?) {
        queue.async { [self] in
            witness.paused = true
            game.fixedCount = pieces
        }
    }
    /// Look at every picture, for the diagnosis
    func look(always: Bool) { queue.async { [self] in self.always = always } }
}
