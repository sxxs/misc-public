import Foundation
import XCTest
import RadarScene
import RadarTypes
@testable import RadarVision

final class GeometryTests: XCTestCase {
    /// 50 cm above the table, straight down, above the point (10, 10) of the sheet; f = 800 px, so 1 cm is 16 px
    private func above(right: [Double], up: [Double]) -> SheetView {
        let pose = CameraPose(width: 960, height: 720, fx: 800, fy: 800, cx: 479.5, cy: 359.5,
                              transform: right + [0] + up + [0] + [0, 1, 0, 0] + [0.1, 0.5, -0.1, 1])
        return SheetView(sheet: trueSheet(.landscape), camera: pose)
    }

    private func check(_ p: Vec2?, _ x: Double, _ y: Double, line: UInt = #line) {
        XCTAssertEqual(p?.x ?? .nan, x, accuracy: 1e-6, line: line)
        XCTAssertEqual(p?.y ?? .nan, y, accuracy: 1e-6, line: line)
    }

    func testCameraStraightAbove() {
        let v = above(right: [1, 0, 0], up: [0, 0, -1])
        check(v.toImage(10, 10), 479.5, 359.5)
        check(v.toImage(15, 10), 559.5, 359.5)      // right on the sheet is right in the picture
        check(v.toImage(10, 15), 479.5, 279.5)      // away from the player is up
        check(v.toImage(15, 10, 10), 579.5, 359.5)  // 10 cm higher: 40 cm away, 1 cm is 20 px
        check(v.toSheet(Vec2(559.5, 279.5)), 15, 15)
        check(Vec2(v.cameraOnSheet.x, v.cameraOnSheet.y), 10, 10)
        XCTAssertEqual(v.cameraOnSheet.z, 50, accuracy: 1e-9)
        XCTAssertEqual(v.angle, atan2(50, hypot(4.85, 0.5)) * 180 / .pi, accuracy: 1e-9)
        let p = v.point(Vec2(579.5, 359.5), depth: 0.4)
        XCTAssertEqual(p.x, 15, accuracy: 1e-9); XCTAssertEqual(p.y, 10, accuracy: 1e-9); XCTAssertEqual(p.z, 10, accuracy: 1e-9)
    }

    /// Calculated by hand: principal point beside the middle, pixels not square
    func testIntrinsicsOfARealLens() {
        let pose = CameraPose(width: 960, height: 720, fx: 710, fy: 716, cx: 490, cy: 352, transform: [1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, 0.1, 0.5, -0.1, 1])
        let v = SheetView(sheet: trueSheet(.landscape), camera: pose)
        check(v.toImage(10, 10), 490, 352)
        check(v.toImage(15, 15), 561, 280.4)
        check(v.toSheet(Vec2(561, 280.4)), 15, 15)
        // Half the size: the outer edges of the picture stay where they are, the centres of the pixels do not
        let half = pose.scaled(toWidth: 480, height: 360)
        XCTAssertEqual([half.fx, half.fy, half.cx, half.cy], [355, 358, 244.75, 175.75])
        check(SheetView(sheet: trueSheet(.landscape), camera: half).toImage(15, 15), 280.25, 139.95)
    }

    func testCameraTurnedByAQuarter() {
        // The right side of the sensor points away from the player
        let v = above(right: [0, 0, -1], up: [-1, 0, 0])
        check(v.toImage(10, 15), 559.5, 359.5)
        check(v.toImage(15, 10), 479.5, 439.5)
        check(v.toSheet(Vec2(559.5, 439.5)), 15, 15)
    }

    func testViewAgreesWithTheRayTracer() {
        for roll in [0.0, 90, -90, 180, 33] {
            let c = real(lean(side: 4, roll: roll)), v = trueView(c)
            for p in [Vec3(0, 0, 0), Vec3(29.7, 21, 0), Vec3(7, 3, 2), Vec3(20, 18, 5)] {
                let s = c.see(p)
                check(v.toImage(p.x, p.y, p.z), s.x, s.y)
            }
            XCTAssertEqual(v.cameraOnSheet.x, c.position.x, accuracy: 1e-9)
            XCTAssertEqual(v.cameraOnSheet.y, c.position.y, accuracy: 1e-9)
            XCTAssertEqual(v.cameraOnSheet.z, c.position.z, accuracy: 1e-9)
        }
    }

    func testNothingBehindTheCameraOrAboveTheHorizon() {
        let v = trueView(lean())
        XCTAssertNil(v.toImage(14, -80))
        XCTAssertNil(v.toSheet(Vec2(480, -400)))
        XCTAssertTrue(v.wholeSheetVisible)
        XCTAssertFalse(trueView(lean(dist: 15)).wholeSheetVisible)
    }

    func testPictureMapping() {
        // 960 x 720 upright in a view of 360 x 800: 0.5 points per pixel, 160 points free above and below
        let m = PictureMapping(imageWidth: 960, imageHeight: 720, viewWidth: 360, viewHeight: 800, quarterTurns: 1)
        XCTAssertEqual(m.scale, 0.5)
        check(m.toView(Vec2(-0.5, -0.5)), 360, 160)   // upper left corner of the sensor comes to the upper right
        check(m.toView(Vec2(959.5, -0.5)), 360, 640)
        check(m.toView(Vec2(-0.5, 719.5)), 0, 160)
        check(PictureMapping(imageWidth: 960, imageHeight: 720, viewWidth: 960, viewHeight: 720, quarterTurns: 0).toView(Vec2(10, 20)), 10.5, 20.5)
        for turns in -1...4 {
            let m = PictureMapping(imageWidth: 960, imageHeight: 720, viewWidth: 390, viewHeight: 700, quarterTurns: turns)
            check(m.toImage(m.toView(Vec2(123, 456))), 123, 456)
        }
    }
}

final class PlacementTests: XCTestCase {
    private func same(_ a: Sheet, _ b: Sheet, line: UInt = #line) {
        XCTAssertEqual(a.size, b.size, line: line)
        for (p, q) in [(a.origin, b.origin), (a.right, b.right), (a.back, b.back), (a.up, b.up)] {
            XCTAssertEqual(p.x, q.x, accuracy: 1e-6, line: line); XCTAssertEqual(p.y, q.y, accuracy: 1e-6, line: line); XCTAssertEqual(p.z, q.z, accuracy: 1e-6, line: line)
        }
    }

    func testExactCornersGiveTheExactSheet() throws {
        for size in [SheetSize.landscape, .portrait] { for roll in [0.0, 90, 180, 270, 20] {
            let c = real(lean(side: 3, size: size, roll: roll)), k = c.corners
            for order in [[0, 1, 2, 3], [2, 0, 3, 1], [3, 2, 1, 0]] {
                let fit = try placeSheet(corners: order.map { k[$0] }, camera: c.pose, size: nil).get()
                same(fit.sheet, trueSheet(size))
                XCTAssertEqual(fit.corners, k)
                XCTAssertLessThan(fit.error, 1e-4)
            }
        } }
    }

    func testAnywhereInTheWorld() throws {
        let c = lean(), pose = elsewhere(c.pose), fit = try placeSheet(corners: c.corners, camera: pose, size: nil).get()
        XCTAssertEqual(fit.sheet.origin.x, 1.3, accuracy: 1e-6); XCTAssertEqual(fit.sheet.origin.y, -0.8, accuracy: 1e-6); XCTAssertEqual(fit.sheet.origin.z, 2.1, accuracy: 1e-6)
        XCTAssertEqual(fit.sheet.up.y, 1, accuracy: 1e-9)
        XCTAssertEqual(SheetView(sheet: fit.sheet, camera: pose).cameraOnSheet.y, -30, accuracy: 1e-4)
    }

    /// Whoever sits at the left short side has that one in front, whatever is down in the picture
    func testFrontIsTheEdgeFacingTheCamera() throws {
        for roll in [0.0, 90, 200] {
            let c = SceneCamera(height: 25, dist: -10, side: -45, roll: roll, width: 960, tall: 720, aim: 0.5)
            let s = try placeSheet(corners: c.corners, camera: c.pose, size: nil).get().sheet
            same(s, Sheet(size: .portrait, origin: Vec3(0, 0, -0.21), right: Vec3(0, 0, 1), back: Vec3(1, 0, 0), up: Vec3(0, 1, 0)))
        }
    }

    /// Held over the sheet the nearest edge is chance. The player sits at the front one, the upper side of the phone
    /// points away from them, whether the phone looks straight down or a little ahead.
    func testFrontWhenHeldOverTheSheet() throws {
        for turns in 0..<4 { for (x, y) in [(15.0, 4.0), (21, 7), (17, 9), (14.85, 11), (6, 15), (25, 18)] { for tilt in [-0.05, 0, 0.3] {
            // Axes of the upright phone in the world: right, up, and back to the player's eye
            let right = [1.0, 0, 0], up = [0, sin(tilt), -cos(tilt)], eye = [0, cos(tilt), sin(tilt)]
            func minus(_ v: [Double]) -> [Double] { v.map { -$0 } }
            // The sensor lies turned in the phone; so many clockwise quarter turns bring its picture upright
            let (sx, sy) = [(right, up), (minus(up), right), (minus(right), minus(up)), (up, minus(right))][turns]
            let pose = CameraPose(width: 960, height: 720, fx: 700, fy: 706, cx: 488, cy: 351, transform: sx + [0] + sy + [0] + eye + [0] + [x / 100, 0.42, -y / 100, 1])
            let k = try SheetView(sheet: trueSheet(.landscape), camera: pose).corners.map { try XCTUnwrap($0) }
            same(try placeSheet(corners: [k[2], k[0], k[3], k[1]], camera: pose, size: nil, quarterTurns: turns).get().sheet, trueSheet(.landscape))
            XCTAssertEqual(try placeSheet(corners: k, camera: pose, size: .portrait, quarterTurns: turns).get().sheet.size, .portrait)
        } } }
        // Beside the sheet the nearest edge still decides
        let c = lean(roll: 90)
        same(try placeSheet(corners: c.corners, camera: c.pose, size: nil, quarterTurns: 1).get().sheet, trueSheet(.landscape))
    }

    func testAskedSize() throws {
        let c = lean()
        XCTAssertEqual(try placeSheet(corners: c.corners, camera: c.pose, size: .landscape).get().sheet, try placeSheet(corners: c.corners, camera: c.pose, size: nil).get().sheet)
        XCTAssertEqual(placeSheet(corners: c.corners, camera: c.pose, size: .portrait), .failure(.wrongShape))
        // Over a corner of the sheet the player decides which side is the front one
        let corner = SceneCamera(height: 25, dist: 15, side: -36, width: 960, tall: 720, aim: 0.5)
        for size in [SheetSize.landscape, .portrait] {
            let s = try placeSheet(corners: corner.corners, camera: corner.pose, size: size).get()
            XCTAssertEqual(s.sheet.size, size)
            XCTAssertLessThan(s.error, 1e-4)
        }
    }

    func testProblems() {
        let c = lean(), pose = c.pose
        func problem(_ k: [Vec2], _ p: CameraPose) -> SheetProblem? { if case let .failure(e) = placeSheet(corners: k, camera: p, size: nil) { return e }; return nil }
        XCTAssertEqual(problem(Array(c.corners.prefix(3)), pose), .noQuad)
        XCTAssertEqual(problem([Vec2(0, 0), Vec2(400, 0), Vec2(100, 100), Vec2(0, 400)], pose), .noQuad)
        XCTAssertEqual(problem([Vec2(5, 5), Vec2(5, 5), Vec2(5, 5), Vec2(5, 5)], pose), .noQuad)
        let far = lean(height: 150, dist: 300)
        XCTAssertEqual(problem(far.corners, far.pose), .tooSmall)
        let flat = lean(height: 4.5, dist: 28)
        XCTAssertEqual(problem(flat.corners, flat.pose), .tooFlat)
        let square = SceneCamera(height: 40, dist: 10, size: SheetSize(width: 21, depth: 21), width: 960, tall: 720)
        XCTAssertEqual(problem(square.corners, square.pose), .wrongShape)
        // The same picture, but the world says that the table is a wall
        var wall = pose
        for k in 0..<4 { let y = pose.transform[4 * k + 1], z = pose.transform[4 * k + 2]; wall.transform[4 * k + 1] = -z; wall.transform[4 * k + 2] = y }
        XCTAssertEqual(problem(c.corners, wall), .notLevel)
    }

    /// Badly tapped corners still tell landscape from portrait
    func testShapeWithBadCorners() {
        var random = SceneRandom(5), right = 0, tried = 0
        while tried < 200 {
            let size = random.next() < 0.5 ? SheetSize.landscape : .portrait
            let c = lean(height: random.next(11, 40), dist: random.next(10, 40), side: random.next(-6, 6), size: size, roll: random.next(0, 360))
            if !visible(c) || trueView(c).angle < 12 { continue }
            tried += 1
            let k = c.corners.map { Vec2($0.x + random.next(-6, 6), $0.y + random.next(-6, 6)) }
            if case let .success(f) = placeSheet(corners: k, camera: c.pose, size: nil), f.sheet.size == size { right += 1 }
        }
        print("shape of the sheet with corner errors up to 6 px: \(right) of \(tried) right")
        XCTAssertGreaterThanOrEqual(right, 190)
    }

    func testRefinedCorners() {
        var random = SceneRandom(11), off: [Double] = []
        for i in 0..<12 {
            let c = lean(height: random.next(12, 30), dist: random.next(25, 32), side: random.next(-5, 5), roll: i % 2 == 0 ? 0 : 180)
            guard visible(c) else { continue }
            let given = c.corners.map { Vec2($0.x + random.next(-6, 6), $0.y + random.next(-6, 6)) }.reversed() as [Vec2]
            let image = render(c, [], light: i % 3 == 0 ? .evening : .day, noise: 5, seed: i)
            off += zip(refineCorners(given, image: image, reach: 12), c.corners.reversed()).map(distance)
        }
        print(String(format: "refined corners: median %.2f px, worst %.2f px of %d", median(off), off.max()!, off.count))
        XCTAssertLessThan(median(off), 0.3)
        XCTAssertLessThan(off.max()!, 1.5)
    }

    func testCornersStayWithoutContrast() {
        let k = [Vec2(100, 100), Vec2(800, 120), Vec2(850, 600), Vec2(60, 580)]
        let white = PixelImage(width: 960, height: 720, pixels: [UInt8](repeating: 230, count: 960 * 720 * 4))
        for (a, b) in zip(refineCorners(k, image: white, reach: 12), k) { XCTAssertEqual(distance(a, b), 0, accuracy: 1e-9) }
        XCTAssertEqual(refineCorners([Vec2(1, 1)], image: white, reach: 12), [Vec2(1, 1)])
    }
}
