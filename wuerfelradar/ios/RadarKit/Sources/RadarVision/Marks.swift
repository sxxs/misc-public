// The four marks of a field on the bare table: finding them, and noticing later whether they or the tracking have moved.

import Foundation
import RadarTypes

/// A pawn or a die that may be a mark
public struct MarkSeen: Equatable, Sendable {
    /// Middle of its foot, px
    public var foot: Vec2
    public var color: PieceColor?
    public var hue, saturation: Double
    /// cm
    public var width, height: Double
    /// 0 to 1: how much it looks like a piece standing on the table
    public var score: Double
    public init(foot: Vec2, color: PieceColor? = nil, hue: Double = 0, saturation: Double = 0, width: Double = 0, height: Double = 0, score: Double = 0) {
        self.foot = foot; self.color = color; self.hue = hue; self.saturation = saturation; self.width = width; self.height = height; self.score = score
    }
}

private enum Search {
    /// Farther marks are too small and too flat, cm from the point below the lens
    static let far = 80.0
    /// Size of a mark, cm
    static let width = 0.7...2.8, height = 0.5...4.5
    /// A field of 40 x 28 cm, cm². A larger one is no better.
    static let usual = 1120.0
    /// So much of what is right before and beside it has to be bare table
    static let bare = 0.6
}

/// Name of a paint by its hue: the middles between the hues where RadarGame starts learning
func paintName(_ hue: Double) -> PieceColor {
    switch hue {
    case 25..<92: .gelb
    case 92..<177: .gruen
    case 177..<289: .blau
    default: .rot
    }
}

/// Pawns and dice on the bare table, best candidates first. The first four are those that span the most likely field:
/// four different colours if possible, and everything else inside.
public func findMarks(_ image: PixelImage, camera: CameraPose, plane: TablePlane, settings: Settings) -> [MarkSeen] {
    guard image.width == camera.width, image.height == camera.height else { return [] }
    let lens = Lens(camera), up = unit(V(plane.normal)), above = dot(lens.position - V(plane.point), up)
    guard above > 0.02 else { return [] }
    // A frame around the point below the lens; the picture shows what lies ahead
    var ahead = lens.forward - dot(lens.forward, up) * up
    if length(ahead) < 0.2 { ahead = lens.right - dot(lens.right, up) * up }
    let back = unit(ahead), right = cross(back, up), foot = lens.position - above * up, reach = Search.far
    let sheet = Sheet(size: SheetSize(width: 2 * reach, depth: 1.5 * reach), origin: Vec3(foot - reach / 100 * right - reach / 200 * back),
                      right: Vec3(right), back: Vec3(back), up: Vec3(up))
    let view = SheetView(sheet: sheet, camera: camera), cam = view.cameraOnSheet

    var cells = Cells(x0: 0, y0: 0, cell: 1.6, cols: Int(2 * reach / 1.6), rows: Int(1.5 * reach / 1.6))
    guard let ground = cells.learn(image, view, leavingOut: [], far: reach) else { return [] }
    let seen = lookAtTable(image, view, Window(view, around: [nil]), (ground, cells.withoutPieces().filled()), relief: nil, shades: nil, settings: settings) { u, v in
        (u - cam.x) * (u - cam.x) + (v - cam.y) * (v - cam.y) <= reach * reach
    }
    var found = seen.blobs.compactMap { b -> (mark: MarkSeen, at: Vec2)? in
        let p = b.piece
        guard Search.width.contains(p.width), Search.height.contains(p.height) || p.height == 0, let at = view.toImage(p.x, p.y) else { return nil }
        let bare = seen.bare(b)
        guard bare >= Search.bare else { return nil }
        // What seems to stand far away may as well be something behind the table
        let away = 50 / max(50, ((p.x - cam.x) * (p.x - cam.x) + (p.y - cam.y) * (p.y - cam.y)).squareRoot())
        let score = min(1, b.strength / 15) * bare * min(1, b.area / 1.2) * away * away * away
        return (MarkSeen(foot: at, color: paintName(p.hue), hue: p.hue, saturation: p.saturation, width: p.width, height: p.height, score: score), Vec2(p.x, p.y))
    }
    found.sort { $0.mark.score > $1.mark.score }
    guard found.count > 4 else { return found.map(\.mark) }

    // Pieces may lie inside the field already: the marks are the four that make the best corners
    let n = min(12, found.count)
    var best: (pick: [Int], value: Double) = ([], -.infinity)
    for a in 0..<n { for b in (a + 1)..<max(a + 1, n) { for c in (b + 1)..<max(b + 1, n) { for d in (c + 1)..<max(c + 1, n) {
        let pick = [a, b, c, d], p = pick.map { found[$0].at }
        guard let order = ring(p) else { continue }
        let q = order.map { p[$0] }
        let area = abs((0..<4).reduce(0) { $0 + q[$1].x * q[($1 + 1) % 4].y - q[($1 + 1) % 4].x * q[$1].y } / 2)
        let colors = Set(pick.map { found[$0].mark.color }).count
        // Whatever else stands there should stand inside
        let shape = Outline(q.reversed()) // `ring` counts the other way round where y points away
        let value = pick.reduce(0) { $0 + found[$1].mark.score } + 0.35 * Double(colors) + 0.15 * min(1, area / Search.usual)
            + found.indices.reduce(0) { $0 + (!pick.contains($1) && shape.inner(found[$1].at.x, found[$1].at.y) > 0 ? 0.5 * found[$1].mark.score : 0) }
        if value > best.value { best = (pick, value) }
    } } } }
    let rest = found.indices.filter { !best.pick.contains($0) }
    return (best.pick + rest).map { found[$0].mark }
}

// MARK: - Do they still stand there?

private enum Shift {
    /// Marks are looked for so far around their places, cm
    static let reach = 7.0
    /// Two marks this near to their places prove that the tracking is right, cm
    static let still = 0.7
    /// Greatest distance from a common movement, cm
    static let agree = 0.6
    /// Tracking errors are small: turn in radians, scale of the distances (the table seems higher or lower)
    static let turn = 0.2, scale = 0.08
    /// Smaller corrections are noise of the measurement, cm. If two marks stand in place, all four have to agree on a
    /// larger one: the coordinates have turned around those two, or one of the others has fallen over.
    static let least = 0.4, sure = 1.5
}

/// Similarity in the plane as complex numbers: p -> turn * p + move
struct Motion2 {
    var turn, move: Vec2

    func callAsFunction(_ p: Vec2) -> Vec2 { Vec2(turn.x * p.x - turn.y * p.y + move.x, turn.x * p.y + turn.y * p.x + move.y) }

    /// Least squares over pairs of points
    init?(_ pairs: [(from: Vec2, to: Vec2)]) {
        let n = Double(pairs.count)
        guard n >= 2 else { return nil }
        let a = Vec2(pairs.reduce(0) { $0 + $1.from.x } / n, pairs.reduce(0) { $0 + $1.from.y } / n)
        let b = Vec2(pairs.reduce(0) { $0 + $1.to.x } / n, pairs.reduce(0) { $0 + $1.to.y } / n)
        var re = 0.0, im = 0.0, all = 0.0
        for p in pairs {
            let x = p.from.x - a.x, y = p.from.y - a.y, u = p.to.x - b.x, v = p.to.y - b.y
            re += x * u + y * v; im += x * v - y * u; all += x * x + y * y
        }
        guard all > 1 else { return nil }
        turn = Vec2(re / all, im / all)
        move = Vec2(b.x - turn.x * a.x + turn.y * a.y, b.y - turn.x * a.y - turn.y * a.x)
    }
    var scale: Double { (turn.x * turn.x + turn.y * turn.y).squareRoot() }
    var angle: Double { atan2(turn.y, turn.x) }
}

private func gap(_ a: Vec2, _ b: Vec2) -> Double { ((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y)).squareRoot() }

/// Where the marks are now, compared with their places
struct MarkCheck {
    /// For every mark: distance of the nearest thing of its colour, infinite if there is none; nil if its place is not in the picture
    var off: [Double?]
    /// The movement at least three marks share, and those marks
    var together: (motion: Motion2, marks: [Int])?

    init(_ image: PixelImage, _ view: SheetView, _ field: Field, _ look: TableLook?, _ settings: Settings) {
        let marks = field.marks
        off = marks.map { m in
            view.toImage(m.at.x, m.at.y).map { $0.x >= 4 && $0.y >= 4 && $0.x < Double(image.width - 4) && $0.y < Double(image.height - 4) } == true ? .infinity : nil
        }
        guard marks.count == 4, let known = look?.reference() ?? TableLook.guess(image, view) else { return }
        let region = Region(field, view, grow: Shift.reach), box = region.window(view, field.outline)
        var shades: [Shade]? = []
        for m in marks where shades?.contains(where: { hueDifference($0.hue, m.hue) < 15 }) == false { shades?.append(Shade(hue: m.hue, saturation: m.saturation)) }
        if marks.contains(where: { $0.saturation <= 0 }) { shades = nil }
        let seen = lookAtTable(image, view, box, known, relief: nil, shades: shades, settings: settings) { u, v in
            // Only around the marks: the middle of the field does not matter here
            marks.contains { m in
                let p = Vec2(region.cam.x + (u - region.cam.x) * region.pull, region.cam.y + (v - region.cam.y) * region.pull)
                return min(gap(Vec2(u, v), m.at), gap(p, m.at)) <= Shift.reach
            }
        }
        let near = marks.map { m in
            seen.blobs.filter { (shades == nil || hueDifference($0.piece.hue, m.hue) <= settings.hueTolerance) && gap(Vec2($0.piece.x, $0.piece.y), m.at) <= Shift.reach }
                .map { Vec2($0.piece.x, $0.piece.y) }
        }
        for i in 0..<4 { if off[i] != nil { off[i] = near[i].map { gap($0, marks[i].at) }.min() ?? .infinity } }

        // Every pair of marks proposes a movement
        var best = (count: 2, error: Double.infinity)
        for i in 0..<4 { for j in (i + 1)..<4 { for a in near[i] { for b in near[j] {
            guard let first = Motion2([(marks[i].at, a), (marks[j].at, b)]), abs(first.scale - 1) < 1.5 * Shift.scale, abs(first.angle) < 1.2 * Shift.turn else { continue }
            var pairs: [(from: Vec2, to: Vec2)] = [], who: [Int] = []
            for k in 0..<4 {
                let want = first(marks[k].at)
                guard let hit = near[k].min(by: { gap($0, want) < gap($1, want) }), gap(hit, want) < 2 * Shift.agree else { continue }
                pairs.append((marks[k].at, hit)); who.append(k)
            }
            guard who.count >= 3, let all = Motion2(pairs), abs(all.scale - 1) < Shift.scale, abs(all.angle) < Shift.turn else { continue }
            let error = pairs.map { gap(all($0.from), $0.to) }.max()!
            guard error < Shift.agree else { continue }
            if who.count > best.count || (who.count == best.count && error < best.error) { best = (who.count, error); together = (all, who) }
        } } } }
    }

    /// Two marks on their places: then the coordinates are right, whatever happened to the other two
    var inPlace: Bool { off.filter { $0 ?? .infinity < Shift.still }.count >= 2 }

    /// How far the coordinates are off, cm; infinite if the marks are gone, nil if too few of their places are in the picture
    func drift(_ field: Field) -> Double? {
        let known = off.compactMap { $0 }.sorted()
        guard known.count >= 2 else { return nil }
        if inPlace { return known[1] }
        if let together { return together.marks.map { gap(together.motion(field.marks[$0].at), field.marks[$0].at) }.max() }
        return known[1]
    }
}

/// Corrects the field when ARKit has lost its place a little: if at least three marks have moved together and rigidly,
/// not they have moved but the coordinates. nil if there is nothing to correct (less than 4 mm, or two marks stand where
/// they belong) or if it cannot be told. A single mark that was pushed, knocked over or hidden changes nothing.
public func realign(field: Field, image: PixelImage, camera: CameraPose, look: TableLook? = nil, settings: Settings = Settings()) -> Field? {
    guard field.kind == .table, image.width == camera.width, image.height == camera.height else { return nil }
    let view = SheetView(sheet: field.sheet, camera: camera), check = MarkCheck(image, view, field, look, settings)
    guard let (motion, who) = check.together else { return nil }
    let most = who.map { gap(motion(field.marks[$0].at), field.marks[$0].at) }.max()!
    guard most >= (check.inPlace ? Shift.sure : Shift.least), !check.inPlace || who.count == 4 else { return nil }
    // Seen on a plane that is assumed too low everything looks larger: the scale gives the true height below the lens
    let k = motion.scale, cam = view.cameraOnSheet, s = field.sheet
    func place(_ p: Vec2) -> V {
        let q = motion(p), x = cam.x + (q.x - cam.x) / k, y = cam.y + (q.y - cam.y) / k, z = cam.z * (1 - 1 / k)
        return V(s.origin) + (x * V(s.right) + y * V(s.back) + z * V(s.up)) / 100
    }
    let origin = place(Vec2(0, 0)), right = unit(place(Vec2(10, 0)) - origin)
    var out = field
    out.sheet = Sheet(size: s.size, origin: Vec3(origin), right: Vec3(right), back: Vec3(cross(V(s.up), right)), up: s.up)
    return out
}
