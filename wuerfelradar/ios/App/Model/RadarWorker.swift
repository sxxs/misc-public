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
    var canTap = false, wantsStore = false, measuring = false
    var learned: [LearnedColor]?
    var pattern: [Piece]?
    var verdict: Verdict?
    var live: Sight?
    var round = 0, checks = 0
    /// Setting the sheet anew would not end the round; the player has been told to do it
    var keepsPattern = false, asksForSheet = false
    var motion = 0.0
    /// nil until the sheet is set
    var view: SheetView?
    var camera: CameraPose?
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
    private var sheet: Sheet?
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
    init(settings: Settings, deliver: @escaping @Sendable (RadarSnapshot, [Effect]) -> Void) {
        game = Game(settings: settings)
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
        last.tracking = frame.tracking
        last.hasDepth = frame.depth != nil
        last.view = nil
        var effects: [Effect] = []
        let before = game
        var eyes: WatchedEyes?
        if let sheet {
            let view = SheetView(sheet: sheet, camera: frame.camera)
            last.view = view
            let trouble: String?
            switch frame.tracking {
            // What lies outside the picture cannot be judged. The rim that is ignored anyway may be cut off:
            // corners set by hand at the edge of the picture would otherwise stop the game for good.
            case .normal: trouble = view.sees(rim: game.settings.margin) ? nil : "Das Blatt ist nicht ganz im Bild. Stell das iPhone zurecht oder richte das Blatt neu aus."
            case .limited(let text), .unavailable(let text): trouble = text
            }
            let watched = WatchedEyes(FrameEyes(image: frame.image, depth: frame.depth, view: view))
            eyes = watched
            effects = game.step(now: clock, eyes: watched, trackingTrouble: trouble, always: always)
        }
        last.cost = CACurrentMediaTime() - begun
        publish(effects)
        witness.saw(frame, sheet: sheet, eyes: eyes, before: before, after: game, effects: effects, cost: last.cost)
    }

    private func publish(_ effects: [Effect]) {
        last.generation = generation
        last.phase = game.phase
        last.title = game.title
        last.hint = game.hint
        last.canTap = game.canTap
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

    /// `fit` and `still`, the frozen picture if the corners were set by hand, are for the log only
    func place(_ sheet: Sheet, generation: Int, fit: SheetFit? = nil, still: CameraFrame? = nil) {
        queue.async { [self] in
            self.sheet = sheet
            self.generation = generation
            let before = game, effects = game.sheetPlaced(now: clock, size: sheet.size)
            publish(effects)
            witness.placed(sheet, fit: fit, still: still, before: before, after: game, effects: effects)
        }
    }

    func forgetSheet(generation: Int) {
        queue.async { [self] in
            sheet = nil
            self.generation = generation
            last.view = nil
            command(.app, "Blatt wird gesucht") { $0.forgetSheet(now: clock) }
        }
    }

    private func command(_ kind: Entry.Kind, _ text: String, _ run: (inout Game) -> [Effect]) {
        let before = game, effects = run(&game)
        publish(effects)
        witness.did(kind, text, before: before, after: game, effects: effects)
    }

    func learnAgain() { queue.async { [self] in command(.tap, "Knopf: Farben neu lernen") { $0.learnAgain(now: clock) } } }
    func newPattern() { queue.async { [self] in command(.tap, "Knopf: neues Muster") { $0.newPattern(now: clock) } } }
    func tap() {
        queue.async { [self] in
            let before = game
            publish(game.tap(now: clock))
            witness.tapped(before: before, after: game)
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
        queue.async { [self] in witness.reported(choice, words: words, picture: picture, sheet: sheet, game: game, then: then) }
    }
    /// Before pictures come again after the menu
    func goOn() { queue.async { [self] in witness.paused = true } }
    /// Look at every picture, for the diagnosis
    func look(always: Bool) { queue.async { [self] in self.always = always } }
}
