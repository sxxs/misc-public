// Pose of the sheet from its four corners. The size of A4 and the focal length are known, so the corners alone
// give the place of the sheet in the room; no plane detection is needed.

import Foundation
import RadarTypes

public enum SheetProblem: Error, Equatable {
    /// not four corners of a convex shape
    case noQuad
    case tooSmall
    /// camera too close to the plane of the table
    case tooFlat
    /// normal more than 25 degrees off the vertical
    case notLevel
    /// neither landscape nor portrait A4 fits, or not the asked one
    case wrongShape
}

public struct SheetFit: Equatable, Sendable {
    public let sheet: Sheet
    /// Root mean square distance between given and projected corners, px
    public let error: Double
    /// The given corners in the order front left, front right, back right, back left
    public let corners: [Vec2]
}

enum Limits {
    /// Smallest sheet, share of the picture
    static let area = 0.005
    /// Smallest angle above the table towards the middle of the sheet, degrees
    static let angle = 8.0
    static let tilt = 25.0
    /// Greatest error: px of a picture 960 px wide, and share of the root of the area of the sheet in the picture. Refined
    /// corners of A4 fit within 1 px, tapped ones within 4. More means that the sheet is not A4, and then its pose is wrong:
    /// kitchen paper with an error of 14 px came out tilted by 6 degrees.
    static let error = 6.0, relativeError = 0.025
}

/// Indices of the corners, counterclockwise as seen in the picture (y down). That is the order front left, front right,
/// back right, back left for a sheet seen from above, starting anywhere and however the picture is turned.
func ring(_ p: [Vec2]) -> [Int]? {
    guard p.count == 4, p.allSatisfy({ $0.x.isFinite && $0.y.isFinite }) else { return nil }
    let cx = p.reduce(0) { $0 + $1.x } / 4, cy = p.reduce(0) { $0 + $1.y } / 4
    let order = (0..<4).sorted { atan2(p[$0].y - cy, p[$0].x - cx) > atan2(p[$1].y - cy, p[$1].x - cx) }
    for i in 0..<4 {
        let a = p[order[i]], b = p[order[(i + 1) % 4]], c = p[order[(i + 2) % 4]]
        if (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x) >= 0 { return nil }
    }
    return order
}

private func area(_ p: [Vec2]) -> Double {
    abs((0..<4).reduce(0) { $0 + p[$1].x * p[($1 + 1) % 4].y - p[($1 + 1) % 4].x * p[$1].y } / 2)
}

/// Pose of a rectangle in optical axes, m: X = x * right + y * back + z * up + origin
private struct Pose {
    var right, back, up, origin: V

    /// Starting value: the homography between the plane and the picture holds the pose up to noise
    init?(corners: [Vec2], size: SheetSize, lens: Lens) {
        let w = size.width / 100, d = size.depth / 100
        let rays = corners.map { let r = lens.ray($0); return Vec2(r.x, r.y) }
        guard let h = homography(from: [Vec2(0, 0), Vec2(w, 0), Vec2(w, d), Vec2(0, d)], to: rays) else { return nil }
        var a = V(h.m[0], h.m[3], h.m[6]), b = V(h.m[1], h.m[4], h.m[7]), t = V(h.m[2], h.m[5], h.m[8])
        let k = 1 / (length(a) * length(b)).squareRoot() // t.z = 1 before scaling: the sheet lies in front
        a = unit(a); b = unit(b); t *= k
        // Nearest pair of right-angled axes: turn both by the same amount
        let sum = unit(a + b), side = unit(cross(cross(a, b), sum))
        right = (sum - side) * 0.5.squareRoot(); back = (sum + side) * 0.5.squareRoot()
        up = cross(right, back); origin = t
        guard up.x.isFinite, origin.z.isFinite else { return nil }
    }

    func corner(_ i: Int, _ size: SheetSize) -> V {
        origin + (i == 1 || i == 2 ? size.width / 100 : 0) * right + (i >= 2 ? size.depth / 100 : 0) * back
    }

    /// Turned by a small rotation vector and shifted
    func moved(_ s: [Double]) -> Pose {
        let w = V(s[0], s[1], s[2]), angle = length(w)
        var p = self
        if angle > 0 {
            let n = w / angle, c = cos(angle), q = sin(angle)
            func turn(_ v: V) -> V { c * v + q * cross(n, v) + (1 - c) * dot(n, v) * n }
            p.right = unit(turn(right)); p.up = unit(cross(p.right, turn(back))); p.back = cross(p.up, p.right)
        }
        p.origin += V(s[3], s[4], s[5])
        return p
    }

    func residuals(_ corners: [Vec2], _ size: SheetSize, _ c: CameraPose) -> [Double]? {
        var out: [Double] = []
        for i in 0..<4 {
            let p = corner(i, size)
            if p.z < 1e-3 { return nil }
            out.append(c.cx + c.fx * p.x / p.z - corners[i].x)
            out.append(c.cy + c.fy * p.y / p.z - corners[i].y)
        }
        return out
    }

    /// Levenberg-Marquardt on the reprojection error. Returns the root mean square distance, px.
    mutating func refine(_ corners: [Vec2], _ size: SheetSize, _ c: CameraPose) -> Double {
        guard var r = residuals(corners, size, c) else { return .infinity }
        var cost = r.reduce(0) { $0 + $1 * $1 }, damping = 1e-3
        for _ in 0..<30 {
            var J = [[Double]](repeating: [Double](repeating: 0, count: 6), count: 8)
            for i in 0..<4 {
                let p = corner(i, size), arm = p - origin
                for k in 0..<6 {
                    var axis = V.zero
                    axis[k % 3] = 1
                    let d = k < 3 ? cross(axis, arm) : axis
                    J[2 * i][k] = c.fx * (d.x - p.x / p.z * d.z) / p.z
                    J[2 * i + 1][k] = c.fy * (d.y - p.y / p.z * d.z) / p.z
                }
            }
            var better = false
            while !better && damping < 1e6 {
                let rows = (0..<6).map { a -> [Double] in
                    (0..<6).map { b in
                        let s = (0..<8).reduce(0) { $0 + J[$1][a] * J[$1][b] }
                        return a == b ? s * (1 + damping) : s
                    } + [-(0..<8).reduce(0) { $0 + J[$1][a] * r[$1] }]
                }
                guard let step = solve(rows) else { damping *= 10; continue }
                let next = moved(step)
                if let q = next.residuals(corners, size, c), case let n = q.reduce(0, { $0 + $1 * $1 }), n < cost {
                    better = true
                    let done = cost - n < 1e-10 * cost + 1e-12
                    self = next; r = q; cost = n; damping = max(damping / 10, 1e-9)
                    if done { return (cost / 4).squareRoot() }
                } else { damping *= 10 }
            }
            if !better { break }
        }
        return (cost / 4).squareRoot()
    }
}

/// Places the sheet in the world. Corners in any order. Without a size both shapes are tried and the smaller error
/// wins. Front becomes the edge that faces the camera, whatever is down in the picture. With a size, front is the edge
/// of that length that faces the camera; if another edge clearly faces it more, the answer is `wrongShape`.
/// A lens over the sheet has no nearest edge that means anything: then front is where the lower side of the phone points.
/// `quarterTurns` as in PictureMapping says how the phone is held.
public func placeSheet(corners: [Vec2], camera: CameraPose, size: SheetSize?, quarterTurns: Int? = nil) -> Result<SheetFit, SheetProblem> {
    guard let order = ring(corners) else { return .failure(.noQuad) }
    let q = order.map { corners[$0] }, pixels = area(q)
    guard pixels >= Limits.area * Double(camera.width * camera.height) else { return .failure(.tooSmall) }
    let lens = Lens(camera)
    let limit = min(Limits.error * Double(max(camera.width, camera.height)) / 960, Limits.relativeError * pixels.squareRoot())

    // Either the edge from corner 0 to 1 is a long one or the next one is
    var fits: [(pose: Pose, size: SheetSize, error: Double)] = []
    for s in [SheetSize.landscape, .portrait] {
        guard var pose = Pose(corners: q, size: s, lens: lens) else { continue }
        let error = pose.refine(q, s, camera)
        fits.append((pose, s, error))
    }
    fits.sort { $0.error < $1.error }
    guard let best = fits.first, best.error <= limit else { return .failure(.wrongShape) }

    // "Away from the player", seen from above: the way the phone looks when it stands, its upper side when it lies flat
    let away = quarterTurns.map { V([0, -1, 0, 1][(($0 % 4) + 4) % 4], [-1, 0, 1, 0][(($0 % 4) + 4) % 4], 1) }

    /// The sheet with corner `turns` as front left one, how much its front faces the camera (1 on the edge), and how
    /// well its back lies away from the player
    func turned(_ pose: Pose, _ s: SheetSize, _ turns: Int) -> (sheet: Sheet, facing: Double, ahead: Double) {
        var p = pose, size = s
        for i in 0..<turns {
            p.origin += (i % 2 == 0 ? s.width : s.depth) / 100 * p.right
            (p.right, p.back) = (p.back, -p.right)
            size = SheetSize(width: size.depth, depth: size.width)
        }
        let middle = p.origin + size.width / 200 * p.right + size.depth / 200 * p.back
        let sheet = Sheet(size: size, origin: Vec3(lens.toWorld(p.origin)), right: Vec3(lens.turnToWorld(p.right)),
                          back: Vec3(lens.turnToWorld(p.back)), up: Vec3(lens.turnToWorld(p.up)))
        return (sheet, dot(middle, p.back) / (size.depth / 200), away.map { dot($0, p.back) } ?? 0)
    }

    var problem = SheetProblem.wrongShape
    for fit in fits where fit.error <= limit {
        let sides = (0..<4).map { (turns: $0, turned(fit.pose, fit.size, $0)) }
        let nearest = sides.max { $0.1.facing < $1.1.facing }!
        var choice = nearest
        if away != nil, nearest.1.facing < 1 {
            choice = sides.filter { size == nil || $0.1.sheet.size == size }.max { $0.1.ahead < $1.1.ahead }!
        } else if let size, nearest.1.sheet.size != size {
            // Over a corner of the sheet or from above no edge is clearly the front one: then the player decides
            let other = sides.filter { $0.1.sheet.size == size }.max { $0.1.facing < $1.1.facing }!
            guard other.1.facing > 0, nearest.1.facing < 1 || other.1.facing > 0.75 * nearest.1.facing else { continue }
            choice = other
        }
        let sheet = choice.1.sheet, view = SheetView(sheet: sheet, camera: camera)
        if sheet.up.y < cos(Limits.tilt * .pi / 180) { problem = .notLevel; continue }
        if view.angle < Limits.angle { problem = .tooFlat; continue }
        return .success(SheetFit(sheet: sheet, error: fit.error, corners: (0..<4).map { q[($0 + choice.turns) % 4] }))
    }
    return .failure(problem)
}
