import Foundation
import XCTest
import RadarScene
import RadarTypes
@testable import RadarVision

final class PlaneKeeperTests: XCTestCase {
    private func setup(_ seed: Int) -> (setup: Setup, pose: CameraPose) {
        var random = SceneRandom(seed)
        let s = Setup(&random, 1)
        return (s, s.camera.pose)
    }

    private func off(_ plane: TablePlane?, _ s: Setup) -> Double {
        plane.map { p in s.corners.map { abs(100 * p.height(Vec3($0.x / 100, 0, -$0.y / 100))) }.max()! } ?? .infinity
    }

    func testManyPicturesAreBetterThanOne() {
        let (s, pose) = setup(31)
        var keeper = PlaneKeeper(), single: [Double] = []
        for i in 0..<30 {
            let depth = s.depth(cm: 0.6, seed: 100 + i)
            single.append(off(fitPlane(depth, camera: pose), s))
            keeper.see(depth, camera: pose)
        }
        XCTAssertTrue(keeper.measured)
        XCTAssertLessThan(off(keeper.plane, s), 0.05)
        XCTAssertLessThan(off(keeper.plane, s), single.max()!)
    }

    /// A hand hides the table for a moment: the plane stays. Another table takes over after a while.
    func testKeepsAndChangesTheTable() throws {
        let (s, pose) = setup(32)
        var keeper = PlaneKeeper()
        for i in 0..<5 { keeper.see(s.depth(seed: i), camera: pose) }
        let first = try XCTUnwrap(keeper.plane)
        XCTAssertEqual(keeper.see(DepthMap(width: 256, height: 192, metres: [Float](repeating: 0.1, count: 256 * 192)), camera: pose), first)
        var higher = pose
        higher.transform[13] += 0.2 // the table is 20 cm higher, too
        for i in 0..<30 { keeper.see(s.depth(seed: 50 + i), camera: higher) }
        XCTAssertEqual(try XCTUnwrap(keeper.plane).point.y, 0.2, accuracy: 0.003)
    }

    /// Depth of the bare table and a box on it, m; `box` from its lowest to its highest corner
    private func depth(_ pose: CameraPose, _ box: (low: Vec3, high: Vec3), seed: Int) -> DepthMap {
        var random = SceneRandom(seed), metres = [Float](repeating: 0, count: 256 * 192)
        let lens = Lens(pose), o = lens.position, low = V(box.low), high = V(box.high)
        for y in 0..<192 { for x in 0..<256 {
            let p = Vec2((Double(x) + 0.5) * Double(pose.width) / 256 - 0.5, (Double(y) + 0.5) * Double(pose.height) / 192 - 0.5), r = lens.turnToWorld(lens.ray(p))
            var t = r.y < -1e-6 ? -o.y / r.y : 5
            let a = (low - o) / r, b = (high - o) / r, near = pointwiseMin(a, b).max(), far = pointwiseMax(a, b).min()
            if near > 0, near < far { t = min(t, near) }
            metres[y * 256 + x] = Float(min(t, 5) + random.next(-0.003, 0.003))
        } }
        return DepthMap(width: 256, height: 192, metres: metres)
    }

    /// The first pictures show the lid of the game box or a book more than the table. As soon as the table is the larger
    /// surface again it has to win, however good the box was.
    func testDoesNotStayOnTheBox() {
        let size = SheetSize(width: 30, depth: 22)
        for (name, high, box) in [("box", 0.32, (low: Vec3(-0.41, 0, -0.25), high: Vec3(-0.04, 0.05, 0.02))), ("book", 0.19, (low: Vec3(-0.34, 0, -0.24), high: Vec3(-0.1, 0.025, 0)))] {
            let down = CameraPose(width: 960, height: 720, fx: 700, fy: 700, cx: 480, cy: 360, transform: [1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, -0.22, high, -0.12, 1])
            for (i, side) in [-6.0, 0, 5].enumerated() {
                let pose = lean(height: 20, dist: 16, side: side, size: size, f: 0.74, aim: 0.45).pose
                var keeper = PlaneKeeper()
                for k in 0..<22 { keeper.see(depth(down, box, seed: k), camera: down) }
                XCTAssertEqual(keeper.plane?.point.y ?? 0, box.high.y, accuracy: 0.002, "\(name): it fills the picture")
                for k in 0..<22 { keeper.see(depth(pose, box, seed: 100 * i + k), camera: pose) }
                let off = [Vec3(0, 0, 0), Vec3(0.3, 0, 0), Vec3(0.3, 0, -0.22), Vec3(0, 0, -0.22)].map { abs(100 * (keeper.plane?.height($0) ?? 9)) }.max()!
                XCTAssertLessThan(off, 0.1, "\(name), camera \(side) cm to the side")
            }
        }
    }

    func testPlanesOfARKit() throws {
        let (s, pose) = setup(33), up = Vec3(0, 1, 0)
        let middle = Vec3(s.camera.size.width / 200, 0, -s.camera.size.depth / 200)
        let table = PlanePatch(centre: middle, up: up, along: Vec3(1, 0, 0), width: 0.3, depth: 0.3)
        let floor = PlanePatch(centre: Vec3(middle.x, -0.74, middle.z), up: up, along: Vec3(0, 0, 1), width: 4, depth: 4)
        XCTAssertEqual(tablePlane(among: [floor, table], camera: pose), table.plane)
        XCTAssertNil(tablePlane(among: [floor], camera: pose, far: 0.7), "too far to be the table")
        XCTAssertNil(tablePlane(among: [PlanePatch(centre: Vec3(3, 0, 3), up: up, along: Vec3(1, 0, 0), width: 0.5, depth: 0.5)], camera: pose))
        XCTAssertNil(tablePlane(among: [], camera: pose))

        var keeper = PlaneKeeper()
        XCTAssertEqual(keeper.see(nil, camera: pose, patches: [floor, table]), table.plane)
        XCTAssertFalse(keeper.measured)
        XCTAssertEqual(keeper.see(nil, camera: pose), table.plane, "it stays where it was")
        var low = table
        low.centre.y = -0.05
        keeper = PlaneKeeper()
        keeper.see(nil, camera: pose, patches: [low])
        keeper.see(s.depth(), camera: pose, patches: [low])
        XCTAssertTrue(keeper.measured, "the LiDAR knows better")
        XCTAssertLessThan(off(keeper.plane, s), 0.1)
    }

    func testFollowsOnlyWhatTwoPicturesSay() throws {
        let (s, _) = setup(35), pose = s.camera.pose, f = s.field, look = s.learnt(f)
        var lost = f, follower = FieldFollower()
        lost.sheet = shifted(f.sheet, 1.5, -1)
        func see(_ field: Field, _ seed: Int, resting: Bool = true) -> Field? {
            follower.follow(field, image: s.picture([], seed: seed), camera: pose, look: look, settings: settings, resting: resting)
        }
        XCTAssertNil(see(lost, 1, resting: false))
        XCTAssertNil(see(lost, 2), "one picture is not enough")
        let back = try XCTUnwrap(see(lost, 3))
        XCTAssertLessThan(hypot(back.sheet.origin.x - f.sheet.origin.x, back.sheet.origin.z - f.sheet.origin.z), 0.003)
        XCTAssertNil(see(back, 4), "now it is right")
        XCTAssertNil(see(lost, 5), "and nobody looks again before the next movement")
        XCTAssertNil(see(lost, 6))
        XCTAssertNil(see(lost, 7, resting: false))
        XCTAssertNil(see(lost, 8))
        XCTAssertNotNil(see(lost, 9))
    }

    /// Four pieces of a round take part in the search for the marks
    func testFindsTheFieldAgain() throws {
        let (s, pose) = setup(34), f = s.field, view = SheetView(sheet: f.sheet, camera: pose), size = f.sheet.size
        let right = zip(f.outline, f.marks).map { MarkSeen(foot: view.toImage($0.x, $0.y)!, color: $1.color, hue: $1.hue, saturation: $1.saturation) }
        let pieces = [Vec2(0.3, 0.3), Vec2(0.7, 0.35), Vec2(0.65, 0.7), Vec2(0.3, 0.65)].map { MarkSeen(foot: view.toImage($0.x * size.width, $0.y * size.depth)!, color: .rot, hue: 0, saturation: 0.8) }
        let found = try placeField(among: pieces + right, like: f, camera: pose, plane: truePlane).get()
        XCTAssertTrue(found.facing(like: f).fits(f))
        XCTAssertNotNil(found.learned)
        // Nothing fits: then the likeliest ones
        let first = Array(right.dropLast() + pieces)
        XCTAssertEqual(placeField(among: first, like: f, camera: pose, plane: truePlane), placeField(marks: Array(first.prefix(4)), camera: pose, plane: truePlane))
    }
}
