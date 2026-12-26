import Foundation
import QuartzCore
import RadarGame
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
        if let sheet {
            let view = SheetView(sheet: sheet, camera: frame.camera)
            last.view = view
            let trouble: String?
            switch frame.tracking {
            // What lies outside the picture cannot be judged. The rim that is ignored anyway may be cut off:
            // corners set by hand at the edge of the picture would otherwise stop the game for good.
            case .normal: trouble = view.sees(rim: game.settings.margin) ? nil : "Das Blatt ist nicht ganz im Bild. Stell das iPhone zurecht oder setz die Ecken neu."
            case .limited(let text), .unavailable(let text): trouble = text
            }
            effects = game.step(now: clock, eyes: FrameEyes(image: frame.image, depth: frame.depth, view: view),
                                trackingTrouble: trouble, always: always)
        }
        last.cost = CACurrentMediaTime() - begun
        publish(effects)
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
        last.motion = game.motion
        deliver(last, effects)
    }

    // MARK: Commands. The time is that of the last picture, because the game compares it with the pictures.

    func place(_ sheet: Sheet, generation: Int) {
        queue.async { [self] in
            self.sheet = sheet
            self.generation = generation
            publish(game.sheetPlaced(now: clock))
        }
    }

    func forgetSheet(generation: Int) {
        queue.async { [self] in
            sheet = nil
            self.generation = generation
            last.view = nil
            publish(game.forgetSheet(now: clock))
        }
    }

    func learnAgain() { queue.async { [self] in publish(game.learnAgain(now: clock)) } }
    func newPattern() { queue.async { [self] in publish(game.newPattern(now: clock)) } }
    func tap() { queue.async { [self] in publish(game.tap(now: clock)) } }
    func use(_ settings: Settings) { queue.async { [self] in game.settings = settings } }
    /// Look at every picture, for the diagnosis
    func look(always: Bool) { queue.async { [self] in self.always = always } }
}
