import Foundation
import XCTest
import RadarScene
import RadarTypes
@testable import RadarVision

/// Placing the field: paper of any size on a known plane, A4 without one, and the field as data
final class FieldTests: XCTestCase {
    private func degrees(_ a: Vec3, _ b: Vec3) -> Double { acos(min(1, max(-1, dot(V(a), V(b))))) * 180 / .pi }

    /// The size is measured. Corners off by up to 2 px, the plane from noisy depth.
    func testPaperOfAnySize() throws {
        var random = SceneRandom(21), sizes: [Double] = [], feet: [Double] = [], missed = 0, n = 0
        while n < 30 {
            let size = SheetSize(width: random.next(14, 42), depth: random.next(14, 30))
            let c = lean(height: random.next(12, 28), dist: random.next(16, 34), side: random.next(-5, 5), size: size, roll: n % 2 == 0 ? 0 : 90)
            guard visible(c), trueView(c).angle > 14 else { continue }
            n += 1
            let things: [Thing] = [.die(.rot, 0.3 * size.width, 0.3 * size.depth), .pawn(.blau, 0.7 * size.width, 0.6 * size.depth)]
            let depth = roughDepth(renderDepth(c, things), c, cm: 0.2, seed: n), plane = try XCTUnwrap(fitPlane(depth, camera: c.pose, near: nil))
            let corners = c.corners.map { Vec2($0.x + random.next(-2, 2), $0.y + random.next(-2, 2)) }
            let f = try placeField(corners: [corners[2], corners[0], corners[3], corners[1]], kind: .paper, camera: c.pose, plane: plane).get()
            XCTAssertEqual(f.kind, .paper); XCTAssertEqual(f.marks, [])
            // From the side another edge may be the front one
            let g = [f, f.turned(1), f.turned(2), f.turned(3)].max { $0.sheet.right.x < $1.sheet.right.x }!
            sizes += [abs(g.sheet.size.width - size.width), abs(g.sheet.size.depth - size.depth)]
            let eyes = FrameEyes(image: render(c, things, seed: n), depth: depth, view: SheetView(sheet: g.sheet, camera: c.pose), field: g)
            let seen = eyes.look(colors: nil, settings: settings).pieces
            for t in things {
                let off = seen.map { p in let q = inScene(g.sheet, p.x, p.y); return distance(Vec2(q.x, q.y), place(t)) }.min() ?? .infinity
                if off < 1.2 { feet.append(off) } else { missed += 1 }
            }
            missed += max(0, seen.count - things.count)
        }
        print(String(format: "paper of any size with a plane: sides off by median %.2f, worst %.2f cm; pieces off by median %.2f, worst %.2f cm, %d of 60 missed or wrong", median(sizes), sizes.max()!, median(feet), feet.max()!, missed))
        XCTAssertLessThan(sizes.max()!, 1); XCTAssertLessThan(feet.max()!, 1); XCTAssertLessThanOrEqual(missed, 1)
    }

    /// Without a plane A4 has to be assumed. Another sheet must be refused before its pose gets badly wrong.
    func testOtherPaperWithoutAPlane() {
        func table(_ limits: (Double) -> Bool) -> (accepted: Int, tilt: Double, tried: Int) {
            var random = SceneRandom(22), out = (accepted: 0, tilt: 0.0, tried: 0)
            while out.tried < 200 {
                // Kitchen paper and the like
                let size = SheetSize(width: random.next(22, 30), depth: random.next(20, 27))
                let c = lean(height: random.next(14, 28), dist: random.next(20, 32), side: random.next(-5, 5), size: size)
                guard visible(c), trueView(c).angle > 14 else { continue }
                let ratio = size.width / size.depth
                if abs(ratio - 1.414) < 0.14 || abs(ratio - 0.707) < 0.07 { continue }
                out.tried += 1
                if case .success(let fit) = placeSheet(corners: c.corners, camera: c.pose, size: nil), limits(fit.error) {
                    out.accepted += 1; out.tilt = max(out.tilt, degrees(fit.sheet.up, Vec3(0, 1, 0)))
                }
            }
            return out
        }
        let now = table { _ in true }
        print(String(format: "sheets 10 %% or more off the shape of A4, no plane: %d of %d accepted, tilted by up to %.1f degrees", now.accepted, now.tried, now.tilt))
        XCTAssertLessThanOrEqual(now.accepted, 10)
        // A square sheet, near and large in the picture
        let c = lean(height: 24, dist: 22, size: SheetSize(width: 26, depth: 23))
        XCTAssertEqual(placeSheet(corners: c.corners, camera: c.pose, size: nil), .failure(.wrongShape))
        // With the plane it is as good as any other
        let f = try? placeField(corners: c.corners, kind: .paper, camera: c.pose, plane: truePlane).get()
        XCTAssertEqual(f?.sheet.size.width ?? 0, 26, accuracy: 1e-6); XCTAssertEqual(f?.sheet.size.depth ?? 0, 23, accuracy: 1e-6)
    }

    func testProblems() {
        let c = lean(size: SheetSize(width: 30, depth: 20)), pose = c.pose
        func problem(_ q: [Vec2], _ kind: FieldKind = .table, _ plane: TablePlane = truePlane, _ pose: CameraPose) -> SheetProblem? {
            if case .failure(let e) = placeField(corners: q, kind: kind, camera: pose, plane: plane) { return e }; return nil
        }
        func corners(_ p: [Vec2]) -> [Vec2] { p.map { trueView(c).toImage($0.x, $0.y)! } }
        XCTAssertNil(problem(c.corners, .paper, truePlane, pose))
        XCTAssertEqual(problem(Array(c.corners.prefix(3)), .table, truePlane, pose), .noQuad)
        XCTAssertEqual(problem(c.corners, .table, TablePlane(point: Vec3(0, 0, 0), normal: Vec3(1, 0, 0)), pose), .notLevel)
        XCTAssertEqual(problem(c.corners, .table, TablePlane(point: Vec3(0, 1, 0), normal: Vec3(0, 1, 0)), pose), .tooFlat)
        XCTAssertEqual(problem(corners([Vec2(10, 5), Vec2(15, 5), Vec2(15, 10), Vec2(10, 10)]), .table, truePlane, pose), .tooSmall)
        // Marks may stand crooked, paper may not
        let crooked = corners([Vec2(0, 0), Vec2(30, 3), Vec2(25, 20), Vec2(4, 18)])
        XCTAssertNil(problem(crooked, .table, truePlane, pose))
        XCTAssertEqual(problem(crooked, .paper, truePlane, pose), .wrongShape)
    }

    /// With the lens over the field the way the phone is held says where the front is
    func testFrontWhenHeldOverTheField() throws {
        let q = [Vec2(1, 0), Vec2(29, 1), Vec2(30, 20), Vec2(0, 21)]
        for turns in 0..<4 {
            let right = [1.0, 0, 0], up = [0, 0, -1.0], eye = [0, 1.0, 0]
            func minus(_ v: [Double]) -> [Double] { v.map { -$0 } }
            let (sx, sy) = [(right, up), (minus(up), right), (minus(right), minus(up)), (up, minus(right))][turns]
            let pose = CameraPose(width: 960, height: 720, fx: 700, fy: 706, cx: 488, cy: 351, transform: sx + [0] + sy + [0] + eye + [0] + [0.21, 0.42, -0.07, 1])
            let view = SheetView(sheet: trueSheet(.landscape), camera: pose), k = try q.map { try XCTUnwrap(view.toImage($0.x, $0.y)) }
            let f = try placeField(corners: [k[2], k[0], k[3], k[1]], kind: .table, camera: pose, plane: truePlane, quarterTurns: turns).get()
            for (a, b) in zip(f.outline, q) { let p = inScene(f.sheet, a.x, a.y); XCTAssertLessThan(distance(Vec2(p.x, p.y), b), 1e-6, "turned \(turns)") }
        }
    }

    func testFieldAsData() throws {
        var random = SceneRandom(23)
        let s = Setup(&random, 0), f = s.field
        let copy = try JSONDecoder().decode(Field.self, from: JSONEncoder().encode(f))
        XCTAssertEqual(copy, f)
        XCTAssertEqual(f.learned?.count, 4)
        let look = s.learnt(f)
        XCTAssertTrue(look.ready)
        let again = try JSONDecoder().decode(TableLook.self, from: JSONEncoder().encode(look)), image = s.picture(), view = SheetView(sheet: f.sheet, camera: s.camera.pose)
        func see(_ l: TableLook) -> Sight { FrameEyes(image: image, depth: nil, view: view, field: f, look: l).look(colors: f.learned, settings: settings) }
        XCTAssertEqual(see(again), see(look))

        // Turned fields are the same places in the room
        for n in -1...4 {
            let g = f.turned(n)
            for i in 0..<4 {
                let a = inScene(g.sheet, g.outline[i].x, g.outline[i].y), j = (i + n + 4) % 4, b = inScene(f.sheet, f.outline[j].x, f.outline[j].y)
                XCTAssertLessThan(hypot(a.x - b.x, a.y - b.y), 1e-6)
                XCTAssertEqual(g.marks[i].color, f.marks[j].color)
            }
            let back = g.facing(like: f)
            XCTAssertEqual(back.marks.map(\.color), f.marks.map(\.color)); XCTAssertTrue(back.fits(f))
        }
        var other = f
        other.outline[2].x -= 3
        XCTAssertFalse(other.fits(f))
        XCTAssertFalse(Field(kind: .paper, sheet: f.sheet, outline: f.outline).fits(f))
        XCTAssertTrue(view.sees(f, rim: 0))
    }

    /// A crooked field that was found again from another side: its patterns count in the coordinates of the old one
    func testSamePlacesFromAnotherSide() throws {
        let crooked = [Vec2(0, 0), Vec2(28, 0), Vec2(36, 20), Vec2(8, 20)], colors: [PieceColor] = [.gelb, .gruen, .blau, .rot]
        func field(_ c: SceneCamera, _ random: inout SceneRandom) throws -> Field {
            let view = trueView(c)
            return try placeField(marks: zip(crooked, colors).map { p, color in
                let k = view.toImage(p.x, p.y)!
                return MarkSeen(foot: Vec2(k.x + random.next(-1, 1), k.y + random.next(-1, 1)), color: color)
            }, camera: c.pose, plane: truePlane).get()
        }
        var random = SceneRandom(25), worst = 0.0
        let size = SheetSize(width: 36, depth: 20), front = lean(height: 24, dist: 24, size: size)
        let old = try field(front, &random)
        for turn in [0, 90, 180, 270] {
            // The camera goes around the field: the same picture of a field that is turned
            let a = Double(turn) * .pi / 180, m = Vec2(18, 10)
            func around(_ v: [Double]) -> [Double] { [v[0] * cos(a) + v[2] * sin(a), v[1], v[2] * cos(a) - v[0] * sin(a)] }
            var c = front.pose
            let t = c.transform
            for k in 0..<3 { c.transform.replaceSubrange((4 * k)..<(4 * k + 3), with: around(Array(t[(4 * k)..<(4 * k + 3)]))) }
            let at = around([t[12] - m.x / 100, t[13], t[14] + m.y / 100])
            c.transform.replaceSubrange(12..<15, with: [at[0] + m.x / 100, at[1], at[2] - m.y / 100])
            let view = SheetView(sheet: trueSheet(.landscape), camera: c)
            let marks = zip(crooked, colors).map { p, color in
                let k = view.toImage(p.x, p.y)!
                return MarkSeen(foot: Vec2(k.x + random.next(-1, 1), k.y + random.next(-1, 1)), color: color)
            }
            let new = try placeField(marks: marks, camera: c, plane: truePlane).get().facing(like: old)
            XCTAssertTrue(new.fits(old), "\(turn)")
            XCTAssertEqual(new.marks.map(\.color), old.marks.map(\.color))
            for p in [Vec2(4, 3), Vec2(18, 10), Vec2(30, 17)] {
                let u = inScene(old.sheet, p.x, p.y), v = inScene(new.sheet, p.x, p.y)
                worst = max(worst, hypot(u.x - v.x, u.y - v.y))
            }
        }
        print(String(format: "a crooked field seen from four sides: the same coordinates mean places %.2f cm apart at most", worst))
        XCTAssertLessThan(worst, 0.4)
    }

    /// Noise and a die that lies still are rest, a die that was moved is motion
    func testRestOnWood() {
        var random = SceneRandom(24), rest: [Double] = [], moved: [Double] = []
        for i in 0..<16 {
            var s = Setup(&random, i)
            s.things = s.scatter(&random, 2)
            let f = s.field, view = SheetView(sheet: f.sheet, camera: s.camera.pose)
            func sample(_ things: [Thing], _ seed: Int) -> [Float] { FrameEyes(image: s.picture(things, seed: seed), depth: nil, view: view, field: f).sample() }
            let a = sample(s.things, 1)
            rest.append(motion(a, sample(s.things, 2)))
            moved.append(motion(a, sample([s.things[0]], 2)))
        }
        print(String(format: "wood at rest: at most %.2f %% differ; one piece taken away: at least %.2f %%", rest.max()!, moved.min()!))
        XCTAssertLessThan(rest.max()!, settings.motionShare); XCTAssertGreaterThan(moved.min()!, settings.motionShare)
    }
}
