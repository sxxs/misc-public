import Observation
import QuartzCore
import RadarLog
import RadarTypes
import RadarVision
import UIKit

/// Setting the four corners of the field: marks on the bare table, or a sheet of paper. As long as nobody touches the
/// picture the app proposes them by itself and the picture stays live. The first touch freezes the picture: the points
/// belong to exactly this one.
@MainActor @Observable
final class CornerDesk {
    struct Still {
        var picture: UIImage
        var frame: CameraFrame
    }

    private(set) var kind = FieldKind.table
    /// nil while the app is searching by itself
    private(set) var still: Still?
    /// px of the frozen picture
    private(set) var points: [Vec2] = []
    /// As it was found: in front is the side that faces the camera
    private var found: Field?
    /// How well A4 fits, px; nil if the size was measured on the plane of the table
    private(set) var error: Double?
    private(set) var problem: SheetProblem?
    /// Why the four marks that the search sees make no field. Moving them is the only way out, so it is said at once.
    private(set) var obstacle: SheetProblem?
    private(set) var dragging: Int?
    /// The search has run for a while without result
    private(set) var stuck = false
    /// How many marks the last picture showed
    private(set) var seen = 0

    /// A round is waiting for this field. Its pattern only fits the same field with the same front edge.
    struct Kept {
        var field: Field
        /// The world has started anew since, so its place says nothing any more
        var lost: Bool
    }
    private(set) var kept: Kept?

    /// Quarter turns of the front edge the player has asked for
    private var quarters = 0

    /// The field that was found, in the way the running round needs it
    var field: Field? {
        guard let found else { return nil }
        guard let kept else { return found.turned(quarters) }
        if knowsFront { return found.facing(like: kept.field) }
        let ways = ways
        return ways.isEmpty ? found.turned(quarters) : ways[quarters % ways.count]
    }
    /// The place in the room or four marks of different colours tell where the front edge was
    private var knowsFront: Bool { kept.map { !$0.lost || ($0.field.learned != nil && found?.learned != nil) } ?? false }
    /// All ways in which the waiting round could lie on what was found
    private var ways: [Field] {
        guard let kept, let found else { return [] }
        return (0..<4).map(found.turned).filter { $0.fits(kept.field) }.map { $0.framed(like: kept.field) }
    }
    /// A round waits, and nothing tells which of several edges was the front one
    var asksForFront: Bool { kept != nil && !knowsFront && ways.count > 1 }
    /// The front edge is the player's business
    var canTurn: Bool { found != nil && (kept == nil || asksForFront) }
    /// The round cannot go on with what was found
    var losesPattern: Bool { field.map { field in kept.map { !field.fits($0.field) } ?? false } ?? false }
    /// Nobody can say where the corners lie on a table whose height is not known
    private var needsPlane: Bool { kind == .table && points.count == 4 && found == nil && problem == nil }

    /// The menu is open: no new pictures, so nothing to search in
    @ObservationIgnored var waits = false

    /// Said before the hint until the field is found
    var notice = ""

    @ObservationIgnored private var grip = Vec2(0, 0)
    @ObservationIgnored private var search: Task<Void, Never>?
    /// Looks in a row without the marks
    @ObservationIgnored private var misses = 0
    /// What the last look found wrong with four marks
    @ObservationIgnored private var suspicion: SheetProblem?
    /// The plane the points were laid on
    @ObservationIgnored private var usedPlane: TablePlane?
    /// cm: on a plane that lies otherwise by more than that the field has another size
    private static let lift = 0.2
    /// Older pictures may show the table as it was, or lie in coordinates that ARKit has given up
    @ObservationIgnored private var since = 0.0
    /// Marks in the frozen picture, and the points that were tapped and not yet pulled to one of them
    @ObservationIgnored private var spots: [MarkSeen] = []
    @ObservationIgnored private var fresh: Set<Int> = []
    /// Why the last look found nothing, for the log
    @ObservationIgnored private(set) var why = "noch nicht gesucht"

    // MARK: Searching

    func begin(worker: RadarWorker, source: FrameSource, kind: FieldKind, kept: Kept? = nil) {
        clear()
        self.kind = kind
        self.kept = kept
        since = CACurrentMediaTime()
        search = Task { [weak self] in
            // Only time in which there was something to search counts, not the question for the camera or the start of ARKit
            var begun: Double?
            while !Task.isCancelled {
                if let latest = worker.latest, latest.tracking == .normal, let self, latest.time > since, CACurrentMediaTime() - latest.time < 1 {
                    begun = begun ?? CACurrentMediaTime()
                } else {
                    begun = nil
                    if self?.stuck == true { self?.stuck = false }
                }
                if self?.waits == false { await self?.lookOnce(worker: worker, source: source) }
                try? await Task.sleep(for: .milliseconds(self?.found == nil ? 200 : 600))
                guard let self, !Task.isCancelled else { return }
                if found == nil, !stuck, !waits, let begun, CACurrentMediaTime() - begun > 6 {
                    stuck = true
                    getStuck(worker.latest)
                }
            }
        }
    }

    /// The first thing that can go wrong on a real table, so its picture is kept, once per search
    private func getStuck(_ frame: CameraFrame?) {
        let what = kind == .table ? "Hütchen" : "Blatt"
        Recorder.shared.note(.problem, "\(what) nicht gefunden: \(why)", ["why": .text(why), "field": .text(kind.rawValue)])
        guard let frame else { return }
        Recorder.shared.moment("\(what) nicht gefunden", frame: frame, field: nil, ground: nil, settings: Settings(), learned: nil, pattern: nil, sight: nil)
    }

    /// ARKit has begun anew: what the pictures so far say about places is worth nothing
    func forgetPictures() {
        since = CACurrentMediaTime()
        lastPlane = nil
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
        found = nil
        error = nil
        problem = nil
        (obstacle, suspicion, usedPlane) = (nil, nil, nil)
        dragging = nil
        kept = nil
        quarters = 0
        misses = 0
        seen = 0
        spots = []
        fresh = []
        why = "noch nicht gesucht"
        stuck = false
        notice = ""
        lastPlane = nil
    }

    private func lookOnce(worker: RadarWorker, source: FrameSource) async {
        guard let before = worker.latest, before.tracking == .normal, before.time > since else { return why = "Lage unsicher" }
        if kind == .table { await lookForMarks(before) } else { await lookForPaper(before, worker, source) }
    }

    private func lookForMarks(_ frame: CameraFrame) async {
        guard let plane = frame.plane else { return why = "die Tischfläche ist noch nicht bekannt" }
        let old = kept?.field, turns = quarterTurns
        let (marks, result) = await Task.detached(priority: .userInitiated) { () -> ([MarkSeen], Result<Field, SheetProblem>) in
            let marks = findMarks(frame.image, camera: frame.camera, plane: plane, settings: Settings())
            let four = Array(marks.prefix(4))
            return (marks, old.map { placeField(among: marks, like: $0, camera: frame.camera, plane: plane, quarterTurns: turns) }
                ?? placeField(marks: four, camera: frame.camera, plane: plane, quarterTurns: turns))
        }.value
        guard !Task.isCancelled, !waits, still == nil, frame.time > since else { return }
        if seen != min(4, marks.count) { seen = min(4, marks.count) }
        var trouble: SheetProblem?
        if marks.count >= 4, case .failure(let why) = result { trouble = why }
        // One look may be wrong, two are not
        if trouble == nil || trouble == suspicion, obstacle != trouble { obstacle = trouble }
        suspicion = trouble
        switch result {
        // While a round waits, a piece must not stand in for a mark that a hand covers just now. One careless "Passt" would
        // cost the pattern, so another field is only shown when the old one does not come back.
        case .success(let new) where old.map { old in !(0..<4).contains { new.turned($0).fits(old) } } ?? false && misses < 8 && !losesPattern:
            why = "anderes Feld als vorher"
            misses += 1
        case .success(let new): take(new, nil, frame.camera)
        case .failure(let problem):
            why = marks.count < 4 ? "\(marks.count) von 4 gesehen" : "passt nicht: \(problem)"
            misses += 1
            // Somebody has taken a mark away, or the phone looks elsewhere
            if misses >= 4, found != nil {
                found = nil
                Recorder.shared.note(.sheet, "Hütchen nicht mehr gesehen", ["why": .text(why)])
            }
        }
    }

    private func lookForPaper(_ before: CameraFrame, _ worker: RadarWorker, _ source: FrameSource) async {
        why = "Suche antwortet nicht"
        guard let corners = await source.suggestCorners() else { return why = "kein Blatt im Bild" }
        guard !Task.isCancelled, !waits, still == nil, before.time > since, let frame = worker.latest, frame.tracking == .normal,
              // the proposal does not say to which picture it belongs, so it only counts while the phone rests
              Self.steady(before.camera, frame.camera) else { return why = "iPhone bewegt" }
        let turns = quarterTurns
        let result = await Task.detached(priority: .userInitiated) { () -> Result<(Field, Double?), SheetProblem> in
            let fine = Self.paper(refineCorners(corners, image: frame.image, reach: 10), frame.camera, frame.plane, turns)
            if case .success = fine { return fine }
            return Self.paper(corners, frame.camera, frame.plane, turns)
        }.value
        guard !Task.isCancelled, still == nil, frame.time > since else { return }
        switch result {
        case .success(let (new, error)): take(new, error, frame.camera)
        case .failure(let problem): why = "passt nicht: \(problem)"
        }
    }

    /// Paper of any size on the plane of the table. Without it only A4, whose size gives its place in the room.
    private nonisolated static func paper(_ corners: [Vec2], _ camera: CameraPose, _ plane: TablePlane?, _ turns: Int?) -> Result<(Field, Double?), SheetProblem> {
        if let plane { return placeField(corners: corners, kind: .paper, camera: camera, plane: plane, quarterTurns: turns).map { ($0, nil) } }
        return placeSheet(corners: corners, camera: camera, size: nil, quarterTurns: turns).map { fit in
            let s = fit.sheet.size
            return (Field(kind: .paper, sheet: fit.sheet, outline: [Vec2(0, 0), Vec2(s.width, 0), Vec2(s.width, s.depth), Vec2(0, s.depth)]), fit.error)
        }
    }

    private func take(_ new: Field, _ newError: Double?, _ camera: CameraPose) {
        misses = 0
        if let old = found {
            // Keep a good proposal, otherwise the grid trembles
            let a = Self.corners(old, camera), b = Self.corners(new.facing(like: old), camera)
            let shift = zip(a, b).map { p, q in p.flatMap { p in q.map { hypot(p.x - $0.x, p.y - $0.y) } } ?? 99 }.max() ?? 99
            let better = error.map { old in newError.map { $0 < old - 0.4 } ?? true } ?? false
            // The same corners in the picture are a field of another size when the plane of the table was wrong before
            guard shift > 6 || better || (old.learned == nil && new.learned != nil) || new.lift(over: old) > Self.lift else { return }
        } else {
            Recorder.shared.note(.sheet, kind == .table ? "Vier Hütchen gefunden" : "Vier Ecken gefunden", [
                "corners": .list(Self.corners(new, camera).compactMap { p in p.map { [.number($0.x, digits: 1), .number($0.y, digits: 1)] } }),
                "colors": .list(new.marks.map { .text($0.color?.rawValue ?? "?") })])
        }
        found = new
        error = newError
        stuck = false
    }

    private static func steady(_ a: CameraPose, _ b: CameraPose) -> Bool {
        guard a.transform.count == 16, b.transform.count == 16 else { return false }
        let way = (12..<15).map { a.transform[$0] - b.transform[$0] }.reduce(0) { $0 + $1 * $1 }.squareRoot()
        let turn = (0..<11).map { abs(a.transform[$0] - b.transform[$0]) }.max() ?? 1
        return way < 0.004 && turn < 0.006
    }

    /// Front left, front right, back right, back left
    static func corners(_ field: Field, _ camera: CameraPose) -> [Vec2?] {
        let view = SheetView(sheet: field.sheet, camera: camera)
        return field.outline.map { view.toImage($0.x, $0.y) }
    }

    // MARK: By hand

    /// A finger comes down at `p` (image px). `reach` is the radius of a handle in image px.
    func touch(_ p: Vec2, reach: Double, frame: CameraFrame?) {
        guard dragging == nil else { return }
        if still == nil {
            guard let frame, frame.tracking == .normal, frame.time > since else { return }
            var proposal: [Vec2] = []
            if let field {
                proposal = Self.corners(field, frame.camera).compactMap { $0 }
                // Beside the handles nothing happens: one careless tap must not throw a good proposal away
                guard proposal.count == 4, nearest(p, proposal, reach) != nil else { return }
            }
            guard let picture = PictureFile.cgImage(frame.image).map(UIImage.init(cgImage:)) else { return }
            search?.cancel()
            obstacle = nil
            points = proposal
            still = Still(picture: picture, frame: frame)
            if kind == .table { findSpots(frame) }
        }
        guard let still else { return }
        if let i = nearest(p, points, reach) {
            dragging = i
            fresh.remove(i) // whoever corrects a point knows better
        } else {
            guard points.count < 4, p.x >= 0, p.y >= 0, p.x < Double(still.frame.image.width), p.y < Double(still.frame.image.height) else { return }
            points.append(p)
            dragging = points.count - 1
            fresh.insert(points.count - 1)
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

    func release() {
        dragging = nil
        nudge()
    }

    /// The marks of the frozen picture, for their colours and for taps beside their feet
    private func findSpots(_ frame: CameraFrame) {
        guard let plane = frame.plane ?? lastPlane else { return }
        Task { [weak self] in
            let marks = await Task.detached(priority: .userInitiated) { findMarks(frame.image, camera: frame.camera, plane: plane, settings: Settings()) }.value
            guard let self, still?.frame.time == frame.time else { return }
            spots = marks
            nudge()
            solve()
        }
    }

    /// A fingertip is wider than the foot of a pawn: a tapped point goes to the foot right beside it
    private func nudge() {
        guard !spots.isEmpty, !fresh.isEmpty else { return }
        for i in fresh where i != dragging && points.indices.contains(i) {
            if let near = spot(points[i], within: 22) { points[i] = near.foot }
            fresh.remove(i)
        }
        solve()
    }

    private func spot(_ p: Vec2, within reach: Double) -> MarkSeen? { nearest(p, spots.map(\.foot), reach).map { spots[$0] } }

    /// Another edge is the front one. While a round waits, only edges come into question on which it could lie.
    func turnFront() {
        quarters += 1
        Recorder.shared.note(.tap, "Knopf: andere Kante vorn")
    }

    /// Camera of the live picture, set by the model
    @ObservationIgnored var lastCamera: CameraPose?
    /// The plane of the table in the live picture, set by the model
    @ObservationIgnored var lastPlane: TablePlane? { didSet {
        guard let lastPlane, still != nil, points.count == 4 else { return }
        if needsPlane || usedPlane.map({ Self.gap($0, lastPlane) > Self.lift && Self.gap($0, lastPlane) < Self.sameTable }) == true { solve() }
    } }
    /// The frozen picture may have been taken before the table was measured well. A plane farther off is another table, cm.
    private static let sameTable = 12.0
    private static func gap(_ a: TablePlane, _ b: TablePlane) -> Double { 100 * max(abs(a.height(b.point)), abs(b.height(a.point))) }
    private func plane(for still: Still) -> TablePlane? {
        guard let old = still.frame.plane, let lastPlane else { return still.frame.plane ?? lastPlane }
        return Self.gap(old, lastPlane) < Self.sameTable ? lastPlane : old
    }
    /// How the phone is held, set by the model. Decides which edge is the front one when it hangs over the field.
    @ObservationIgnored var quarterTurns: Int?

    private func nearest(_ p: Vec2, _ list: [Vec2], _ reach: Double) -> Int? {
        list.indices.map { (i: $0, d: hypot(list[$0].x - p.x, list[$0].y - p.y)) }.filter { $0.d < reach }.min { $0.d < $1.d }?.i
    }

    private func solve() {
        found = nil
        error = nil
        problem = nil
        guard points.count == 4, let still else { return }
        let camera = still.frame.camera, plane = self.plane(for: still)
        usedPlane = plane
        let result: Result<(Field, Double?), SheetProblem>
        if kind == .table {
            guard let plane else { return }
            let marks = points.map { p in
                let near = spot(p, within: 30)
                return MarkSeen(foot: p, color: near?.color, hue: near?.hue ?? 0, saturation: near?.saturation ?? 0)
            }
            result = placeField(marks: marks, camera: camera, plane: plane, quarterTurns: quarterTurns).map { ($0, nil) }
        } else {
            result = Self.paper(points, camera, plane, quarterTurns)
        }
        switch result {
        case .success(let (new, off)): (found, error) = (new, off)
        case .failure(let why): problem = why
        }
    }

    // MARK: Texts

    var title: String {
        if still == nil, found == nil, obstacle == nil { return kind == .table ? "Wo sind die Hütchen?" : "Wo liegt das Blatt?" }
        if still != nil, points.count < 4 { return "Ecke \(min(4, points.count + 1)) von 4 antippen" }
        return found == nil ? "Das passt noch nicht" : "Passt das Feld?"
    }

    var hint: String {
        if losesPattern { return "Das Feld ist anders als vorher. Mit „Passt“ verfällt das Muster." }
        return notice.isEmpty || asksForFront ? advice : "\(notice) \(advice)"
    }

    private var advice: String {
        if asksForFront { return "Ist „vorn“ dieselbe Kante wie vorher? Sonst tippe auf „Andere Kante“. Dann geht die Runde weiter." }
        let marks = kind == .table
        let fits = marks ? "Die Ringe sollen um die Füße der vier Hütchen liegen. Sonst zieh sie zurecht."
            : "Die vier Ecken sollen genau auf dem Blatt sitzen. Sonst zieh sie zurecht."
        if still != nil {
            if points.count < 4 {
                return marks ? "Tippe an den Fuß jedes Hütchens, die Reihenfolge ist egal. Lass den Finger liegen und schieb ihn, die Lupe hilft."
                    : "Die Reihenfolge ist egal. Lass den Finger liegen und schieb ihn, die Lupe hilft."
            }
            return problem?.text(kind) ?? (needsPlane ? Self.noPlane : fits)
        }
        if let found {
            if kept != nil { return "Sitzen die vier Ecken, geht die Runde weiter." }
            return marks && found.learned == nil ? "\(fits) Mit vier verschiedenen Farben sparst du dir das Farbenlernen." : fits
        }
        if let obstacle { return obstacle.advice }
        if stuck {
            guard marks else { return "Ich finde es nicht. Tippe selbst auf die vier Ecken. Passt das Blatt nicht ins Bild, dreh das iPhone quer." }
            if lastPlane == nil { return Self.noPlane }
            return "\((1...3).contains(seen) ? "Ich sehe erst \(seen) Hütchen." : "Ich finde sie nicht.") Tippe selbst an die vier Füße. Passen nicht alle ins Bild, dreh das iPhone quer."
        }
        if marks {
            return kept != nil ? "Alle vier Hütchen ins Bild. Die Teile dürfen liegen bleiben."
                : "Stell vier Hütchen oder Würfel als Ecken auf den Tisch, am besten in vier Farben."
        }
        // Pieces in the corners lead the search astray, elsewhere they do no harm
        return kept != nil ? "Alle vier Ecken ins Bild. Die Teile dürfen liegen bleiben, nur nicht in den Ecken."
            : "Ein leeres weißes Blatt, alle vier Ecken im Bild."
    }

    private static let noPlane = "Ich kenne die Tischfläche noch nicht. Beweg das iPhone langsam ein Stück zur Seite und zurück."
}

private extension SheetProblem {
    /// For four marks that the app has found by itself: nobody has set any points
    var advice: String {
        switch self {
        case .noQuad: "Die vier Hütchen bilden kein Viereck. Stell sie als vier Ecken auf."
        case .notLevel: "Ich kenne die Tischfläche noch nicht genau. Beweg das iPhone langsam ein Stück zur Seite und zurück."
        case .tooSmall, .tooFlat, .wrongShape: text(.table)
        }
    }

    func text(_ kind: FieldKind) -> String {
        let marks = kind == .table
        return switch self {
        case .noQuad: "Das ist kein Viereck. Zieh die Punkte auf \(marks ? "die Füße der Hütchen" : "die Ecken des Blatts")."
        case .tooSmall: marks ? "Die Hütchen stehen zu eng. Stell sie weiter auseinander." : "Das Blatt ist zu klein im Bild. Geh näher heran."
        case .tooFlat: "Der Blick ist zu flach. Stell das iPhone höher oder näher heran."
        case .notLevel: "So kann kein \(marks ? "Tisch" : "Blatt auf dem Tisch") liegen. Prüfe die vier Punkte."
        case .wrongShape: marks ? "Das Feld ist zu groß. Stell die Hütchen enger zusammen." : "Das ist kein Blatt mit vier rechten Winkeln. Prüfe die vier Punkte."
        }
    }
}
