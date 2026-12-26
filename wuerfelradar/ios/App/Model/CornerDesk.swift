import Observation
import QuartzCore
import RadarLog
import RadarTypes
import RadarVision
import UIKit

/// Setting the four corners. As long as nobody touches the picture the app proposes them by itself and the picture
/// stays live. The first touch freezes the picture: the points belong to exactly this one.
@MainActor @Observable
final class CornerDesk {
    struct Still {
        var picture: UIImage
        var frame: CameraFrame
    }

    /// nil while the app is searching by itself
    private(set) var still: Still?
    /// px of the frozen picture
    private(set) var points: [Vec2] = []
    private(set) var fit: SheetFit?
    private(set) var problem: SheetProblem?
    private(set) var dragging: Int?
    /// The search has run for a while without result
    private(set) var stuck = false

    /// A round is waiting for this sheet. Its pattern only fits a sheet of the same size with the same front edge.
    struct Kept {
        var size: SheetSize
        /// Where the sheet lay before, nil if the world has started anew since
        var sheet: Sheet?
    }
    private(set) var kept: Kept?

    /// The front edge as the player has shown it, when nothing else tells
    private var front: Sheet?

    /// The sheet that was found, in the way the running round needs it
    var sheet: Sheet? {
        guard let found = fit?.sheet else { return nil }
        guard let kept else { return found }
        if let known = kept.sheet ?? front { return found.facing(like: known) }
        // The world has started anew. Rather the phone stands elsewhere now than that somebody has turned the paper.
        return found.size == kept.size ? found : found.turned(1)
    }
    /// A round waits, and nothing tells which of the two long edges was the front one
    var asksForFront: Bool { fit != nil && kept != nil && kept?.sheet == nil }
    /// The round cannot go on with what was found
    var losesPattern: Bool { sheet.map { sheet in kept.map { $0.size != sheet.size } ?? false } ?? false }

    /// The menu is open: no new pictures, so nothing to search in
    @ObservationIgnored var waits = false

    /// Said before the hint until the sheet is found
    var notice = ""
    /// The sheet cannot lie the other way round
    private var refusal = ""

    /// Landscape or portrait chosen by hand
    @ObservationIgnored private var size: SheetSize?
    @ObservationIgnored private var grip = Vec2(0, 0)
    @ObservationIgnored private var search: Task<Void, Never>?
    /// Why the last look found nothing, for the log
    @ObservationIgnored private(set) var why = "noch nicht gesucht"

    var isLandscape: Bool { fit.map { $0.sheet.size.width > $0.sheet.size.depth } ?? true }

    // MARK: Searching

    func begin(worker: RadarWorker, source: FrameSource, kept: Kept? = nil) {
        clear()
        self.kept = kept
        search = Task { [weak self] in
            // Only time in which there was something to search counts, not the question for the camera or the start of ARKit
            var begun: Double?
            while !Task.isCancelled {
                if let latest = worker.latest, latest.tracking == .normal, CACurrentMediaTime() - latest.time < 1 {
                    begun = begun ?? CACurrentMediaTime()
                } else {
                    begun = nil
                    if self?.stuck == true { self?.stuck = false }
                }
                if self?.waits == false { await self?.lookOnce(worker: worker, source: source) }
                try? await Task.sleep(for: .milliseconds(self?.fit == nil ? 200 : 600))
                guard let self, !Task.isCancelled else { return }
                if fit == nil, !stuck, let begun, CACurrentMediaTime() - begun > 6 {
                    stuck = true
                    Recorder.shared.note(.problem, "Blatt nicht gefunden: \(why)", ["corners": .text(why), "waits": .flag(waits)])
                }
            }
        }
    }

    func end() {
        search?.cancel()
        search = nil
        clear()
    }

    private func clear() {
        search?.cancel()
        still = nil
        points = []
        fit = nil
        problem = nil
        dragging = nil
        size = nil
        kept = nil
        front = nil
        why = "noch nicht gesucht"
        stuck = false
        notice = ""
        refusal = ""
    }

    private func lookOnce(worker: RadarWorker, source: FrameSource) async {
        guard let before = worker.latest, before.tracking == .normal else { return why = "Lage unsicher" }
        why = "Suche antwortet nicht"
        guard let found = await source.suggestCorners() else { return why = "kein Blatt im Bild" }
        guard !Task.isCancelled, !waits, still == nil, let frame = worker.latest, frame.tracking == .normal,
              // the proposal does not say to which picture it belongs, so it only counts while the phone rests
              Self.steady(before.camera, frame.camera) else { return why = "iPhone bewegt" }
        let chosen = size, turns = quarterTurns
        let result = await Task.detached(priority: .userInitiated) { () -> Result<SheetFit, SheetProblem> in
            let fine = placeSheet(corners: refineCorners(found, image: frame.image, reach: 10), camera: frame.camera, size: chosen, quarterTurns: turns)
            if case .success = fine { return fine }
            return placeSheet(corners: found, camera: frame.camera, size: chosen, quarterTurns: turns)
        }.value
        guard !Task.isCancelled, still == nil, size == chosen else { return }
        if case .failure(let problem) = result { return why = "passt nicht: \(problem)" }
        guard case .success(let new) = result else { return }
        if let old = fit {
            // Keep a good proposal, otherwise the grid trembles
            let view = SheetView(sheet: old.sheet, camera: frame.camera)
            let shift = zip(new.corners, Self.corners(view)).map { p, q in q.map { hypot(p.x - $0.x, p.y - $0.y) } ?? 99 }.max() ?? 99
            guard shift > 6 || new.error < old.error - 0.4 else { return }
        }
        fit = new
        stuck = false
    }

    private static func steady(_ a: CameraPose, _ b: CameraPose) -> Bool {
        guard a.transform.count == 16, b.transform.count == 16 else { return false }
        let way = (12..<15).map { a.transform[$0] - b.transform[$0] }.reduce(0) { $0 + $1 * $1 }.squareRoot()
        let turn = (0..<11).map { abs(a.transform[$0] - b.transform[$0]) }.max() ?? 1
        return way < 0.004 && turn < 0.006
    }

    /// Front left, front right, back right, back left
    static func corners(_ view: SheetView) -> [Vec2?] {
        let s = view.sheet.size
        return [view.toImage(0, 0), view.toImage(s.width, 0), view.toImage(s.width, s.depth), view.toImage(0, s.depth)]
    }

    // MARK: By hand

    /// A finger comes down at `p` (image px). `reach` is the radius of a handle in image px.
    func touch(_ p: Vec2, reach: Double, frame: CameraFrame?) {
        guard dragging == nil else { return }
        if still == nil {
            guard let frame, frame.tracking == .normal else { return }
            var proposal: [Vec2] = []
            if let fit {
                proposal = Self.corners(SheetView(sheet: fit.sheet, camera: frame.camera)).compactMap { $0 }
                // Beside the handles nothing happens: one careless tap must not throw a good proposal away
                guard proposal.count == 4, nearest(p, proposal, reach) != nil else { return }
            }
            guard let picture = PictureFile.cgImage(frame.image).map(UIImage.init(cgImage:)) else { return }
            search?.cancel()
            points = proposal
            still = Still(picture: picture, frame: frame)
        }
        guard let still else { return }
        if let i = nearest(p, points, reach) {
            dragging = i
        } else {
            guard points.count < 4, p.x >= 0, p.y >= 0, p.x < Double(still.frame.image.width), p.y < Double(still.frame.image.height) else { return }
            points.append(p)
            dragging = points.count - 1
        }
        // The finger keeps its offset, so that a point does not jump when it is touched again
        grip = Vec2(points[dragging!].x - p.x, points[dragging!].y - p.y)
        solve()
    }

    func drag(_ p: Vec2) {
        guard let i = dragging, let still else { return }
        points[i] = Vec2(min(Double(still.frame.image.width - 1), max(0, p.x + grip.x)),
                         min(Double(still.frame.image.height - 1), max(0, p.y + grip.y)))
        solve()
    }

    func release() { dragging = nil }

    /// Reads the same four corners the other way round. Often only one way fits, because the focal length is known.
    func turnSheet() {
        guard let old = fit, let camera = still?.frame.camera ?? lastCamera else { return }
        let wanted: SheetSize = isLandscape ? .portrait : .landscape
        let list = still != nil ? points : Self.corners(SheetView(sheet: old.sheet, camera: camera)).compactMap { $0 }
        if case .success(let new) = placeSheet(corners: list, camera: camera, size: wanted, quarterTurns: quarterTurns) {
            size = wanted
            fit = new
            refusal = ""
            Recorder.shared.note(.tap, "Knopf: Blatt \(wanted == .landscape ? "quer" : "hochkant")")
        } else {
            refusal = "Anders herum passt A4 nicht auf diese Ecken."
            Recorder.shared.note(.tap, "Knopf: Blatt \(wanted == .landscape ? "quer" : "hochkant"), passt aber nicht")
        }
    }

    /// The front edge is the one opposite
    func turnFront() {
        front = sheet?.turned(2)
        Recorder.shared.note(.tap, "Knopf: andere Kante vorn")
    }

    /// Camera of the live picture, set by the model
    @ObservationIgnored var lastCamera: CameraPose?
    /// How the phone is held, set by the model. Decides which edge is the front one when it hangs over the sheet.
    @ObservationIgnored var quarterTurns: Int?

    private func nearest(_ p: Vec2, _ list: [Vec2], _ reach: Double) -> Int? {
        list.indices.map { (i: $0, d: hypot(list[$0].x - p.x, list[$0].y - p.y)) }.filter { $0.d < reach }.min { $0.d < $1.d }?.i
    }

    private func solve() {
        fit = nil
        problem = nil
        refusal = ""
        guard points.count == 4, let still else { return }
        switch placeSheet(corners: points, camera: still.frame.camera, size: size, quarterTurns: quarterTurns) {
        case .success(let new): fit = new
        case .failure(let why): problem = why
        }
    }

    // MARK: Texts

    var title: String {
        if still == nil { return fit == nil ? "Wo liegt das Blatt?" : "Passt das Gitter?" }
        if points.count < 4 { return "Ecke \(min(4, points.count + 1)) von 4 antippen" }
        return fit == nil ? "Das passt noch nicht" : "Passt das Gitter?"
    }

    var hint: String {
        if !refusal.isEmpty { return refusal }
        if losesPattern { return "Das Blatt liegt anders herum als vorher. Mit „Passt“ verfällt das Muster." }
        return notice.isEmpty || asksForFront ? advice : "\(notice) \(advice)"
    }

    private var advice: String {
        if asksForFront { return "Ist „vorn“ dieselbe Kante wie vorher? Sonst tippe auf „Andere Kante“. Dann geht die Runde weiter." }
        if still == nil {
            if fit != nil, kept != nil { return "Sitzen die vier Ecken auf dem Blatt, geht die Runde weiter." }
            if fit != nil { return "Die vier Ecken sollen genau auf dem Blatt sitzen. Sonst zieh sie zurecht." }
            if stuck { return "Ich finde es nicht. Tippe selbst auf die vier Ecken. Passt das Blatt nicht ins Bild, dreh das iPhone quer." }
            // Pieces in the corners lead the search astray, elsewhere they do no harm
            return kept != nil ? "Alle vier Ecken ins Bild. Die Teile dürfen liegen bleiben, nur nicht in den Ecken."
                : "Ein leeres weißes A4-Blatt, alle vier Ecken im Bild."
        }
        if points.count < 4 { return "Die Reihenfolge ist egal. Lass den Finger liegen und schieb ihn, die Lupe hilft." }
        return problem?.text ?? "Die vier Ecken sollen genau auf dem Blatt sitzen. Sonst zieh sie zurecht."
    }
}

extension SheetProblem {
    var text: String {
        switch self {
        case .noQuad: "Das ist kein Viereck. Zieh die Punkte auf die Ecken des Blatts."
        case .tooSmall: "Das Blatt ist zu klein im Bild. Geh näher heran."
        case .tooFlat: "Der Blick ist zu flach. Stell das iPhone höher oder näher heran."
        case .notLevel: "So kann kein Blatt auf dem Tisch liegen. Prüfe die vier Punkte."
        case .wrongShape: "Das hat nicht die Form von A4. Prüfe die vier Punkte."
        }
    }
}
