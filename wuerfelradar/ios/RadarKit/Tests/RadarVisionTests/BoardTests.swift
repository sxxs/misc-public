import Foundation
import XCTest
import RadarScene
import RadarTypes
@testable import RadarVision

/// The bare table between four marks. Ray traced wood with grain and a window reflection, matched to a photograph.
final class BoardTests: XCTestCase {
    private func scene(_ test: Int, _ i: Int, pieces: Int) -> (setup: Setup, random: SceneRandom) {
        var random = SceneRandom(1000 * test + i), s = Setup(&random, i)
        s.things = s.scatter(&random, pieces)
        return (s, random)
    }

    private func at(_ f: Field, _ p: Piece) -> Vec2 { let q = inScene(f.sheet, p.x, p.y); return Vec2(q.x, q.y) }

    /// Distance of every thing to its piece, what is missing and what is too much
    private func compare(_ f: Field, _ things: [Thing], _ seen: Sight) -> (off: [Double?], problems: [String]) {
        var left = seen.pieces, off: [Double?] = [], problems: [String] = []
        for t in things {
            let k = left.indices.filter { left[$0].color == color(t) && distance(at(f, left[$0]), place(t)) < 2 }
                .min { distance(at(f, left[$0]), place(t)) < distance(at(f, left[$1]), place(t)) }
            if let k { off.append(distance(at(f, left[k]), place(t))); left.remove(at: k) } else { off.append(nil); problems.append("\(color(t)!) missed") }
        }
        problems += left.map { "\($0.color?.rawValue ?? "?") wrong at \(Int($0.x))|\(Int($0.y))" }
        if seen.blocked { problems.append("blocked") }
        return (off, problems)
    }

    func testPlane() throws {
        let all = sideBySide(40) { i -> (heights: [Double], tilt: Double, again: Double)? in
            var (s, random) = scene(1, i, pieces: 3)
            if i % 3 == 0 { s.things.append(.hand(s.camera.size.width * 0.6, 5, lift: random.next(0, 4))) }
            let depth = s.depth(seed: i)
            guard let plane = fitPlane(depth, camera: s.camera.pose, near: nil), let again = fitPlane(depth, camera: s.camera.pose, near: plane) else { return nil }
            return (s.corners.map { abs(100 * plane.height(Vec3($0.x / 100, 0, -$0.y / 100))) }, acos(min(1, plane.normal.y)) * 180 / .pi, 100 * abs(plane.height(again.point)))
        }
        let good = all.compactMap { $0 }, heights = good.flatMap(\.heights), tilts = good.map(\.tilt)
        print(String(format: "plane from noisy depth: height at the marks off by median %.3f, worst %.3f cm; tilt at most %.2f degrees", median(heights), heights.max()!, tilts.max()!))
        XCTAssertEqual(good.count, all.count)
        XCTAssertLessThan(heights.max()!, 0.1); XCTAssertLessThan(tilts.max()!, 0.3); XCTAssertLessThan(good.map(\.again).max()!, 0.05)
    }

    func testPlaneNeedsATable() {
        let (s, _) = scene(1, 2, pieces: 0), pose = s.camera.pose
        var depth = s.depth()
        XCTAssertNil(fitPlane(DepthMap(width: 0, height: 0, metres: []), camera: pose, near: nil))
        // Another plane 10 cm higher is not the known one
        XCTAssertNil(fitPlane(depth, camera: pose, near: TablePlane(point: Vec3(0, 0.1, 0), normal: Vec3(0, 1, 0))))
        // A wall
        var wall = pose
        for c in 0..<3 { (wall.transform[4 * c + 1], wall.transform[4 * c + 2]) = (wall.transform[4 * c + 2], -wall.transform[4 * c + 1]) }
        XCTAssertNil(fitPlane(depth, camera: wall, near: nil))
        depth.confidence = depth.confidence.map { _ in 0 }
        XCTAssertNil(fitPlane(depth, camera: pose, near: nil))
    }

    func testMarks() {
        let all = sideBySide(60) { i -> (off: [Double], problem: String?) in
            let (s, _) = scene(2, i, pieces: i % 4), pose = s.camera.pose
            let found = findMarks(s.picture(seed: i), camera: pose, plane: truePlane, settings: settings)
            guard found.count >= 4, case .success(let f) = placeField(marks: Array(found.prefix(4)), camera: pose, plane: truePlane) else { return ([], "\(i): \(found.count) found") }
            let off = f.outline.map { p in s.corners.map { distance(at(f, Piece(color: nil, x: p.x, y: p.y)), $0) }.min()! }
            return off.max()! > 1 || f.learned == nil ? ([], "\(i): \(off)") : (off, nil)
        }
        let off = all.flatMap(\.off), problems = all.compactMap(\.problem)
        print(String(format: "marks: %d of 60 fields found; off by median %.2f, worst %.2f cm", 60 - problems.count, median(off), off.max()!), problems)
        XCTAssertLessThanOrEqual(problems.count, 2)
        XCTAssertLessThan(off.max()!, 0.8)
    }

    func testPieces() {
        let all = sideBySide(100) { i -> (off: [Double?], problems: [String]) in
            let (s, _) = scene(3, i, pieces: 2 + i % 3), f = s.field, eyes = FrameEyes(image: s.picture(seed: i), depth: s.depth(seed: i), view: SheetView(sheet: f.sheet, camera: s.camera.pose), field: f, look: s.learnt(f))
            let c = compare(f, s.things, eyes.look(colors: f.learned, settings: settings))
            return (c.off, c.problems.map { "\(i): \($0)" })
        }
        let off = all.flatMap(\.off).compactMap { $0 }, problems = all.flatMap(\.problems)
        print(String(format: "pieces on wood: %d in 100 pictures, off by median %.2f, worst %.2f cm;", all.flatMap(\.off).count, median(off), off.max()!), "problems \(problems)")
        XCTAssertLessThan(median(off), 0.2); XCTAssertLessThan(off.max()!, 0.9)
        XCTAssertLessThanOrEqual(problems.count, 4)
    }

    /// Measured plane, found marks, learned look, and a phone that was touched before the copy: the errors of all steps
    func testWholeChain() {
        let all = sideBySide(60) { i -> (off: [Double], again: [Double], problems: [String]) in
            var (s, random) = scene(4, i, pieces: 3)
            let pose = s.camera.pose
            guard let plane = fitPlane(s.depth([], seed: i), camera: pose, near: nil),
                  case let marks = findMarks(s.picture([], seed: 300 + i), camera: pose, plane: plane, settings: settings), marks.count >= 4,
                  case .success(let f) = placeField(marks: Array(marks.prefix(4)), camera: pose, plane: plane), f.learned != nil else { return ([], [], ["\(i): no field"]) }
            let look = s.learnt(f)
            func see(_ n: Int) -> (off: [Double?], problems: [String]) {
                compare(f, s.things, FrameEyes(image: s.picture(seed: 7 * i + n), depth: s.depth(seed: i + n), view: SheetView(sheet: f.sheet, camera: s.camera.pose), field: f, look: look).look(colors: f.learned, settings: settings))
            }
            let first = see(0)
            s.camera.side += random.next(-0.6, 0.6); s.camera.height += random.next(-0.4, 0.4); s.camera.aim += random.next(-0.03, 0.03)
            let second = see(1)
            return ((first.off + second.off).compactMap { $0 }, zip(first.off, second.off).compactMap { a, b in a.flatMap { a in b.map { abs($0 - a) } } },
                    (first.problems + second.problems).map { "\(i): \($0)" })
        }
        let off = all.flatMap(\.off), again = all.flatMap(\.again), problems = all.flatMap(\.problems)
        print(String(format: "whole chain, 360 pieces in 120 pictures: off by median %.2f, worst %.2f cm; second look differs by median %.2f, worst %.2f cm;", median(off), off.max()!, median(again), again.max()!), "problems \(problems)")
        XCTAssertLessThan(median(off), 0.25); XCTAssertLessThan(off.max()!, 1.2)
        XCTAssertLessThanOrEqual(problems.count, 4)
    }

    /// Yellow close to orange on dark, strongly grained wood: the hardest paint
    func testOrangeYellow() {
        let all = sideBySide(24) { i -> [String] in
            var (s, _) = scene(5, i, pieces: 0)
            s.board.yellow = Vec3(0.9, 0.56, 0.03)
            var random = SceneRandom(i)
            s.things = s.scatter(&random, 3).map { t in let p = place(t); return i % 2 == 0 ? .pawn(.gelb, p.x, p.y, height: 2.5) : .die(.gelb, p.x, p.y) }
            let f = s.field, hue = 46.0, known = f.learned!.map { $0.color == .gelb ? LearnedColor(color: .gelb, hue: hue, saturation: 0.85) : $0 }
            return compare(f, s.things, FrameEyes(image: s.picture(seed: i), depth: nil, view: SheetView(sheet: f.sheet, camera: s.camera.pose), field: f, look: s.learnt(f)).look(colors: known, settings: settings)).problems.map { "\(i): \($0)" }
        }
        print("orange yellow on wood: 72 pieces, problems \(all.flatMap { $0 })")
        XCTAssertLessThanOrEqual(all.flatMap { $0 }.count, 4)
    }

    /// The light changes, with and without pieces: the window moves, a hand beside the field throws its shadow, the camera
    /// exposes differently
    func testChangedLight() {
        let names = ["same", "window", "brighter", "darker", "shadow"]
        let all = sideBySide(40) { i -> (empty: [Int], unlearned: [Int], pieces: [Int], dark: Double) in
            var (s, random) = scene(6, i, pieces: 2)
            let f = s.field, view = SheetView(sheet: f.sheet, camera: s.camera.pose), look = s.learnt(f)
            var moved = s
            moved.board.window = Board.Window()
            let x = random.next(-120, 60), z = random.next(50, 110)
            moved.board.window!.x0 = x; moved.board.window!.x1 = x + 90; moved.board.window!.z0 = z; moved.board.window!.z1 = z + 90
            // The hand itself is cut out of the picture again by means of the depth
            let l = s.light.from, up = 14.0, hand = Thing.hand(s.camera.size.width / 2 + l.x / l.z * up, s.camera.size.depth / 2 + l.y / l.z * up, lift: up - 2)
            func shadow(_ things: [Thing]) -> (image: PixelImage, dark: Double) {
                var image = s.picture(things + [hand], seed: i), n = 0
                let clean = s.picture(things, seed: i), a = renderDepth(s.camera, things + [hand]), b = renderDepth(s.camera, things)
                for y in 0..<720 { for x in 0..<960 {
                    let k = (y * 192 / 720) * 256 + x * 256 / 960, p = (y * 960 + x) * 4
                    let near = [k, max(0, k - 1), min(a.metres.count - 1, k + 1), max(0, k - 256), min(a.metres.count - 1, k + 256)]
                    if near.contains(where: { abs(a.metres[$0] - b.metres[$0]) > 0.002 }) { for j in 0..<3 { image.pixels[p + j] = clean.pixels[p + j] } }
                    else if Int(image.pixels[p]) + 25 < Int(clean.pixels[p]) { n += 1 }
                } }
                return (image, Double(n) / (960 * 720))
            }
            func pictures(_ things: [Thing]) -> [PixelImage] {
                [s.picture(things, seed: i), moved.picture(things, seed: i), s.picture(things, seed: i, exposure: 1.3), s.picture(things, seed: i, exposure: 0.7), shadow(things).image]
            }
            func count(_ things: [Thing], _ look: TableLook?) -> [Int] {
                let depth = s.depth(things, seed: i)
                return pictures(things).enumerated().map { k, p in
                    let c = compare(f, things, FrameEyes(image: p, depth: depth, view: view, field: f, look: look).look(colors: f.learned, settings: settings)).problems
                    if !c.isEmpty { print("changed light \(i) \(names[k]) \(look == nil ? "unlearned" : ""): \(c)") }
                    return c.count
                }
            }
            return (count([], look), count([], nil), count(s.things, look), shadow([]).dark)
        }
        for (name, list) in [("empty", all.map(\.empty)), ("empty, nothing learned", all.map(\.unlearned)), ("2 pieces", all.map(\.pieces))] {
            let sums = names.indices.map { k in list.reduce(0) { $0 + $1[k] } }
            print("changed light, 40 tables, \(name): problems \(zip(names, sums).map { "\($0) \($1)" })")
            XCTAssertLessThanOrEqual(sums.max()!, 2, name)
        }
        print(String(format: "the shadow covers %.0f %% of the picture in the median", 100 * median(all.map(\.dark))))
    }

    func testHand() {
        let all = sideBySide(30) { i -> (depth: Int, blind: Int, window: Int) in
            let (s, _) = scene(7, i, pieces: 0), f = s.field, view = SheetView(sheet: f.sheet, camera: s.camera.pose), look = s.learnt(f), w = s.camera.size.width, d = s.camera.size.depth
            var n = (depth: 0, blind: 0, window: 0)
            for (x, y, lift) in [(0.3 * w, 0.3 * d, 0.0), (0.7 * w, 0.5 * d, -0.5), (0.5 * w, 0.2 * d, 4)] {
                let hand: [Thing] = [.hand(x, y, lift: lift)], image = s.picture(hand, seed: i)
                if !FrameEyes(image: image, depth: s.depth(hand, seed: i), view: view, field: f, look: look).look(colors: f.learned, settings: settings).blocked { n.depth += 1 }
                if !FrameEyes(image: image, depth: nil, view: view, field: f, look: look).look(colors: f.learned, settings: settings).blocked { n.blind += 1 }
            }
            if FrameEyes(image: s.picture([], seed: i, exposure: 0.8), depth: nil, view: view, field: f, look: look).look(colors: f.learned, settings: settings).blocked { n.window = 1 }
            return n
        }
        let blind = all.reduce(0) { $0 + $1.blind }, alarms = all.reduce(0) { $0 + $1.window }
        print("hand on wood, 90 pictures: not noticed \(all.reduce(0) { $0 + $1.depth }) with depth, \(blind) without; false alarms without depth \(alarms) of 30")
        XCTAssertEqual(all.reduce(0) { $0 + $1.depth }, 0)
        XCTAssertLessThanOrEqual(blind, 9)
        XCTAssertEqual(alarms, 0)
    }

    func testDriftAndRealign() {
        let all = sideBySide(48) { i -> (rest: Double, after: [Double], problems: [String]) in
            var (s, random) = scene(8, i, pieces: 3), problems: [String] = [], after: [Double] = []
            let f = s.field, camera = s.camera.pose, view = SheetView(sheet: f.sheet, camera: camera), look = s.learnt(f), image = s.picture(seed: i)
            func drift(_ image: PixelImage, _ field: Field) -> Double? { FrameEyes(image: image, depth: nil, view: SheetView(sheet: field.sheet, camera: camera), field: field, look: look).drift() }
            let rest = drift(image, f) ?? .infinity
            if realign(field: f, image: image, camera: camera, look: look) != nil { problems.append("corrected without need") }

            // The coordinates have moved as a whole. A third of the time a mark is hidden as well.
            let far = random.next(1.2, 5), a = random.next(0, 6.28), k = i % 4, old = s.marks
            var lost = f
            lost.sheet = shifted(f.sheet, far * cos(a), far * sin(a), up: random.next(-0.8, 0.8), turn: random.next(-0.06, 0.06))
            if i % 3 == 0 { s.marks.remove(at: k) }
            let picture = s.picture(seed: i), d = drift(picture, lost) ?? -1
            if d < 1 { problems.append("shift by \(far) seen as \(d)") }
            if let back = realign(field: lost, image: picture, camera: camera, look: look) {
                after = f.outline.map { p in let u = inScene(f.sheet, p.x, p.y), v = inScene(back.sheet, p.x, p.y); return hypot(hypot(u.x - v.x, u.y - v.y), u.z - v.z) }
            } else { problems.append("not corrected, \(far) cm") }

            // One mark pushed, knocked over or gone
            let p = place(old[k]), c = color(old[k])!
            for (name, new) in [("pushed", Thing.pawn(c, p.x + (k == 0 || k == 3 ? 2.5 : -2.5), p.y + (k < 2 ? 1.5 : -1.5), height: 2.5)),
                                ("fallen", .fallen(c, p.x, p.y, turn: random.next(0, 6.28))), ("gone", nil)] {
                s.marks = old
                if let new { s.marks[k] = new } else { s.marks.remove(at: k) }
                let image = s.picture(seed: i + 50), d = drift(image, f) ?? 99
                if d > 0.6 { problems.append("\(name): drift \(d)") }
                if realign(field: f, image: image, camera: camera, look: look) != nil { problems.append("\(name): corrected") }
                let seen = compare(f, s.things, FrameEyes(image: image, depth: nil, view: view, field: f, look: look).look(colors: f.learned, settings: settings))
                problems += seen.problems.map { "\(name): \($0) near \(Int(p.x))|\(Int(p.y))" }
            }
            return (rest, after, problems.map { "\(i) \($0)" })
        }
        let rest = all.map(\.rest), after = all.flatMap(\.after), problems = all.flatMap(\.problems)
        print(String(format: "marks at rest: drift median %.2f, worst %.2f cm; after realign corners off by median %.2f, worst %.2f cm;", median(rest), rest.max()!, median(after), after.max()!), "problems \(problems)")
        XCTAssertLessThan(rest.max()!, 0.6); XCTAssertLessThan(after.max()!, 0.5)
        XCTAssertLessThanOrEqual(problems.count, 5)
    }

    /// Dark, lacquered wood mirrors the feet of the marks and pieces, all the more in the evening and in low sun
    func testDarkWood() {
        let woods = [("dark walnut", Vec3(0.11, 0.06, 0.032)), ("walnut", Vec3(0.2, 0.11, 0.06)), ("cherry", Vec3(0.35, 0.16, 0.08))]
        let low = Light(from: Vec3(0.8, 0.5, 0.35), sun: 0.6, sky: 0.25, tint: [1, 0.85, 0.65], slope: 0)
        for (name, wood) in woods { for (time, light) in [("day", Light.day), ("evening", .evening), ("low sun", low)] {
            let all = sideBySide(12) { i -> (field: Double, off: [Double?], problems: [String]) in
                var random = SceneRandom(5000 + i), s = Setup(&random, i)
                s.board.paint = wood; s.light = light
                s.things = s.scatter(&random, 3)
                let pose = s.camera.pose, marks = findMarks(s.picture([], seed: i), camera: pose, plane: truePlane, settings: settings)
                var worst = Double.infinity
                if marks.count >= 4, case .success(let f) = placeField(marks: Array(marks.prefix(4)), camera: pose, plane: truePlane), f.learned != nil {
                    worst = f.outline.map { p in s.corners.map { distance(at(f, Piece(color: nil, x: p.x, y: p.y)), $0) }.min()! }.max()!
                }
                let f = s.field, eyes = FrameEyes(image: s.picture(seed: i), depth: s.depth(seed: i), view: SheetView(sheet: f.sheet, camera: pose), field: f, look: s.learnt(f))
                let c = compare(f, s.things, eyes.look(colors: f.learned, settings: settings))
                return (worst, c.off, c.problems.map { "\(i): \($0)" })
            }
            let fields = all.map(\.field).max()!, off = all.flatMap(\.off).compactMap { $0 }.max()!, problems = all.flatMap(\.problems)
            print(String(format: "%@, %@: 12 fields off by at most %.1f cm, 36 pieces by %.1f cm, problems", name, time, fields, off), problems)
            XCTAssertLessThan(fields, 0.6); XCTAssertLessThan(off, 0.6); XCTAssertEqual(problems, [])
        } }
    }

    /// A piece of the same colour stands right before a mark and may hide it: it is a piece, not the mark that was pushed
    func testPieceBeforeItsMark() {
        let size = SheetSize(width: 30, depth: 22), corners = [Vec2(0, 0), Vec2(30, 0), Vec2(30, 22), Vec2(0, 22)]
        let all = sideBySide(6) { i -> [String?] in
            let height = [12.0, 16, 22][i / 2], pawns = i % 2 == 0
            func thing(_ c: PieceColor, _ p: Vec2) -> Thing { pawns ? .pawn(c, p.x, p.y, height: 2.5) : .die(c, p.x, p.y, size: 1.5) }
            var random = SceneRandom(90 + i / 2), s = Setup(&random, 0)
            s.board = Board(); s.light = .day; s.corners = corners; s.things = []
            s.camera = lean(height: height, dist: 16, size: size, f: 0.74, aim: 0.45)
            s.marks = zip(corners, [PieceColor.gelb, .gruen, .blau, .rot]).map { thing($1, $0) }
            let f = s.field, look = s.learnt(f), cam = trueView(s.camera).cameraOnSheet
            return [PieceColor.blau, .rot].flatMap { c in stride(from: 2.2, through: 5, by: 0.4).map { d in
                let m = corners[c == .blau ? 2 : 3], l = hypot(cam.x - m.x, cam.y - m.y), things = [thing(c, Vec2(m.x + d * (cam.x - m.x) / l, m.y + d * (cam.y - m.y) / l))]
                let seen = FrameEyes(image: s.picture(things), depth: s.depth(things), view: SheetView(sheet: f.sheet, camera: s.camera.pose), field: f, look: look).look(colors: f.learned, settings: settings)
                return compare(f, things, seen).problems.isEmpty ? nil : String(format: "%@ %@ %.1f cm, camera %.0f", c.rawValue, pawns ? "pawn" : "die", d, height)
            } }
        }.flatMap { $0 }
        let missed = all.compactMap { $0 }
        print("a piece before the mark of its colour: \(missed.count) of \(all.count) wrong", missed)
        // Nothing within 2 cm of a mark is a piece, so dice that nearly touch are at the limit
        XCTAssertLessThanOrEqual(missed.count, 5); XCTAssertEqual(missed.filter { $0.contains("pawn") }, [])
    }

    /// Yellow marks of strong paint and paler yellow pieces: they are still paint. On light wood and overexposed in the
    /// evening such a yellow hardly differs from the table, whatever was learned.
    func testPaleYellow() {
        for (name, wood, limit) in [("teak", Vec3(0.4, 0.25, 0.12), 18), ("walnut", Vec3(0.2, 0.11, 0.06), 6)] {
            let all = sideBySide(24) { i -> [String] in
                var (s, _) = scene(9, i, pieces: 0)
                s.board.yellow = Vec3(0.823, 0.539, 0.08)
                s.board.paint = wood
                var random = SceneRandom(i)
                s.things = s.scatter(&random, 3).map { t in let p = place(t); return i % 2 == 0 ? .pawn(.gelb, p.x, p.y, height: 2.5) : .die(.gelb, p.x, p.y) }
                let f = s.field, known = f.learned!.map { $0.color == .gelb ? LearnedColor(color: .gelb, hue: $0.hue, saturation: 0.88) : $0 }
                return compare(f, s.things, FrameEyes(image: s.picture(seed: i), depth: nil, view: SheetView(sheet: f.sheet, camera: s.camera.pose), field: f, look: s.learnt(f)).look(colors: known, settings: settings)).problems.map { "\(i): \($0)" }
            }.flatMap { $0 }
            print("pale yellow after strong yellow, \(name): 72 pieces, problems \(all.count) \(all.prefix(6))")
            XCTAssertLessThanOrEqual(all.count, limit, name)
        }
    }

    func testSpeedOnWood() {
        var random = SceneRandom(80), s = Setup(&random, 0)
        s.board = Board(); s.light = .day
        s.camera = lean(height: 22, dist: 14, size: SheetSize(width: 30, depth: 22), f: 0.74, aim: 0.45)
        s.corners = [Vec2(0, 0), Vec2(30, 0), Vec2(30, 22), Vec2(0, 22)]
        s.marks = zip(s.corners, [PieceColor.gelb, .gruen, .blau, .rot]).map { .die($1, $0.x, $0.y) }
        s.things = [.die(.rot, 9, 8), .pawn(.gelb, 18, 12), .pawn(.blau, 22, 6)]
        let f = s.field, look = s.learnt(f), image = s.picture(), depth = s.depth(), pose = s.camera.pose
        let eyes = FrameEyes(image: image, depth: depth, view: SheetView(sheet: f.sheet, camera: pose), field: f, look: look)
        func time(_ body: () -> Void) -> Double { median((0..<15).map { _ in let t = Date(); body(); return Date().timeIntervalSince(t) * 1000 }) }
        let a = time { _ = eyes.look(colors: f.learned, settings: settings) }, b = time { _ = eyes.sample() }, c = time { _ = eyes.drift() }
        let d = time { _ = fitPlane(depth, camera: pose, near: nil) }, e = time { _ = findMarks(image, camera: pose, plane: truePlane, settings: settings) }
        let g = time { _ = realign(field: f, image: image, camera: pose, look: look) }
        var l = TableLook(field: f)
        let h = time { l.add(image, view: eyes.view, field: f) }
        print(String(format: "960 x 720 on wood: look %.1f, sample %.1f, drift %.1f, fitPlane %.1f, findMarks %.1f, realign %.1f, TableLook.add %.1f ms", a, b, c, d, e, g, h))
        XCTAssertLessThan(a, 40)
    }
}
