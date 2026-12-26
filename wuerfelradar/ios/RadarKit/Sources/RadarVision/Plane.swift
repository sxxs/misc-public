// The top of the table from the LiDAR. Gravity is known, so nothing that stands upright can pass for a table.

import Foundation
import RadarTypes

private enum Flat {
    /// Greatest angle between the table and the horizontal, degrees
    static let tilt = 8.0
    /// Points nearer than this to the plane belong to it, m: the sensor scatters by about 0.2 cm, pieces are higher
    static let near = 0.006
    /// Farther points are floor or walls and too coarse anyway, m
    static let far = 1.2
    /// How far the table may have moved against `near`, m
    static let known = 0.03
    /// So many points, and so much of all of them, have to agree
    static let count = 300, share = 0.25
}

public extension TablePlane {
    /// Height of a point above the table, m
    func height(_ p: Vec3) -> Double { dot(V(p) - V(point), V(normal)) }
}

/// The largest level surface in the depth map. Pieces, hands and the floor beside the table are outliers. With `near`,
/// the plane found before, only points around it count.
public func fitPlane(_ depth: DepthMap, camera: CameraPose, near: TablePlane? = nil) -> TablePlane? {
    fitPlane(to: cloud(depth, camera: camera), near: near)
}

/// What the LiDAR has measured below the camera, world, m
func cloud(_ depth: DepthMap, camera: CameraPose) -> [V] {
    guard depth.width > 0, depth.height > 0, depth.metres.count == depth.width * depth.height else { return [] }
    let lens = Lens(camera), known = depth.confidence.count == depth.metres.count
    let kx = Double(camera.width) / Double(depth.width), ky = Double(camera.height) / Double(depth.height)
    let step = max(1, depth.width / 128)
    var points: [V] = []
    for y in stride(from: step / 2, to: depth.height, by: step) { for x in stride(from: step / 2, to: depth.width, by: step) {
        let i = y * depth.width + x, m = Double(depth.metres[i])
        guard m.isFinite, m > 0.05, m < Flat.far, !known || depth.confidence[i] > 0 else { continue }
        let p = lens.toWorld(m * lens.ray(Vec2((Double(x) + 0.5) * kx - 0.5, (Double(y) + 0.5) * ky - 0.5)))
        if p.y < lens.position.y { points.append(p) }
    } }
    return points
}

/// How many of the points lie on the plane
func support(_ plane: TablePlane, _ points: [V]) -> Int {
    let at = V(plane.point), up = V(plane.normal)
    return points.reduce(0) { $0 + (abs(dot($1 - at, up)) < Flat.near ? 1 : 0) }
}

func fitPlane(to all: [V], near: TablePlane? = nil) -> TablePlane? {
    let points = near.map { near in all.filter { abs(near.height(Vec3($0))) <= Flat.known } } ?? all
    guard points.count >= Flat.count else { return nil }

    // Planes through three points each; the one most points lie on wins. Repeatable, like everything here.
    let steep = cos(Flat.tilt * .pi / 180), some = stride(from: 0, to: points.count, by: max(1, points.count / 700)).map { points[$0] }
    var state: UInt64 = 0x2545_f491_4f6c_dd1d
    func pick() -> V {
        state ^= state << 13; state ^= state >> 7; state ^= state << 17
        return points[Int(state % UInt64(points.count))]
    }
    func level(_ n: V) -> V? {
        let l = length(n)
        guard l > 1e-9 else { return nil }
        let u = n.y < 0 ? -n / l : n / l
        return u.y >= steep ? u : nil
    }
    var best: (at: V, up: V)?, most = 0
    for _ in 0..<300 {
        let a = pick(), b = pick(), c = pick()
        // Three points close together say little about the direction
        guard length(b - a) > 0.05, length(c - a) > 0.05, let up = level(cross(b - a, c - a)) else { continue }
        let n = some.reduce(0) { $0 + (abs(dot($1 - a, up)) < Flat.near ? 1 : 0) }
        if n > most { most = n; best = (a, up) }
    }
    guard var (at, up) = best else { return nil }

    // Least squares over the points on it: y as a linear function of x and z, for the plane is level
    var used = 0
    for pass in 0..<6 {
        let limit = pass < 2 ? 1.5 * Flat.near : Flat.near
        let on = points.filter { abs(dot($0 - at, up)) < limit }
        used = on.count
        guard on.count >= Flat.count else { return nil }
        let mean = on.reduce(V.zero, +) / Double(on.count)
        var xx = 0.0, xz = 0.0, zz = 0.0, xy = 0.0, zy = 0.0
        for p in on { let d = p - mean; xx += d.x * d.x; xz += d.x * d.z; zz += d.z * d.z; xy += d.x * d.y; zy += d.z * d.y }
        let det = xx * zz - xz * xz
        guard det > 1e-12, let next = level(V(-(xy * zz - zy * xz) / det, 1, -(zy * xx - xy * xz) / det)) else { return nil }
        at = mean; up = next
    }
    guard Double(used) >= Flat.share * Double(points.count) else { return nil }
    return TablePlane(point: Vec3(at), normal: Vec3(up))
}
