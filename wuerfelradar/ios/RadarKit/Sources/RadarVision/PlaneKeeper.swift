// Which plane is the table, from picture to picture.

import Foundation
import RadarTypes

/// A level surface as ARKit reports it: a rectangle somewhere in the room
public struct PlanePatch: Equatable, Sendable {
    /// Middle of the rectangle, world, m
    public var centre: Vec3
    /// Unit vectors: the normal, and the direction in which `width` counts
    public var up, along: Vec3
    /// m
    public var width, depth: Double
    public init(centre: Vec3, up: Vec3, along: Vec3, width: Double, depth: Double) {
        self.centre = centre; self.up = up; self.along = along; self.width = width; self.depth = depth
    }

    public var plane: TablePlane { TablePlane(point: centre, normal: up) }
}

/// The patch the camera looks at. Several rays through the picture each vote for what they hit first: the floor is found as
/// well and is larger, but the table hides it. `rim`: ARKit begins with small patches that grow, m.
public func tablePlane(among patches: [PlanePatch], camera: CameraPose, rim: Double = 0.15, far: Double = 1.5) -> TablePlane? {
    let lens = Lens(camera)
    var votes = [Int](repeating: 0, count: patches.count)
    for y in [0.3, 0.5, 0.7] { for x in [0.3, 0.5, 0.7] {
        let ray = lens.turnToWorld(lens.ray(Vec2(x * Double(camera.width - 1), y * Double(camera.height - 1))))
        var first: (patch: Int, far: Double)?
        for (i, p) in patches.enumerated() {
            let up = V(p.up), down = dot(ray, up)
            guard down < -1e-3 else { continue }
            let t = dot(V(p.centre) - lens.position, up) / down
            guard t > 0, t * length(ray) < far else { continue }
            let off = lens.position + t * ray - V(p.centre), along = V(p.along), across = cross(up, along)
            guard abs(dot(off, along)) <= p.width / 2 + rim, abs(dot(off, across)) <= p.depth / 2 + rim, t < first?.far ?? .infinity else { continue }
            first = (i, t)
        }
        if let first { votes[first.patch] += 1 }
    } }
    guard let best = votes.indices.max(by: { votes[$0] < votes[$1] }), votes[best] >= 3 else { return nil }
    return patches[best].plane
}

/// Measures the plane of the table over many pictures of one world. A new coordinate system needs a new keeper.
public struct PlaneKeeper: Sendable {
    public private(set) var plane: TablePlane?
    /// The plane comes from the LiDAR, not from ARKit
    public private(set) var measured = false

    /// Single measurements scatter; so many of them count. Then only every `rare`-th picture is measured.
    private static let most = 20, rare = 10
    /// A plane that is off by less is the same one, m. Another one has to hold so many times the points of the known one, so
    /// many measurements in a row: then the first pictures showed the lid of a box, or somebody has gone to another table.
    private static let same = 0.005, larger = 1.5, patience = 8
    private var count = 0, rivals = 0, pictures = 0

    public init() {}

    /// One picture with safe tracking. `patches`: what ARKit has found, for phones without LiDAR.
    @discardableResult
    public mutating func see(_ depth: DepthMap?, camera: CameraPose, patches: [PlanePatch] = []) -> TablePlane? {
        pictures += 1
        if measured, count >= Self.most, rivals == 0, pictures % Self.rare != 0 { return plane }
        if let depth {
            let points = cloud(depth, camera: camera), free = fitPlane(to: points)
            guard measured, let known = plane else {
                if let free { (plane, measured, count) = (free, true, 1); return plane }
                return patch(patches, camera)
            }
            func same(_ p: TablePlane) -> Bool { abs(known.height(p.point)) < Self.same }
            if let free, !same(free), Double(support(free, points)) > Self.larger * Double(support(known, points)) {
                rivals += 1
                if rivals >= Self.patience { (plane, count, rivals) = (free, 1, 0) }
                return plane
            }
            rivals = 0
            if let new = free.flatMap({ same($0) ? $0 : nil }) ?? fitPlane(to: points, near: known), same(new) {
                count = min(Self.most, count + 1)
                plane = Self.mean(known, new, 1 / Double(count))
            }
            return plane
        }
        return patch(patches, camera)
    }

    /// ARKit smooths its planes itself
    private mutating func patch(_ patches: [PlanePatch], _ camera: CameraPose) -> TablePlane? {
        if !measured, let new = tablePlane(among: patches, camera: camera) { plane = new }
        return plane
    }

    /// The new plane has the share `k`. Compared where it was measured: far away a tiny tilt makes a large difference.
    private static func mean(_ old: TablePlane, _ new: TablePlane, _ k: Double) -> TablePlane {
        TablePlane(point: Vec3(V(new.point) - (1 - k) * old.height(new.point) * V(old.normal)),
                   normal: Vec3(unit((1 - k) * V(old.normal) + k * V(new.normal))))
    }
}
