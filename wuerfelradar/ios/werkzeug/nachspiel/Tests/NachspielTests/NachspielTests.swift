import Foundation
import XCTest
@testable import NachspielKit
import RadarLog
import RadarScene
import RadarTypes
import RadarVision

final class NachspielTests: XCTestCase {
    private var root = URL(fileURLWithPath: "/")

    override func setUpWithError() throws {
        root = FileManager.default.temporaryDirectory.appendingPathComponent("NachspielTests-\(UUID().uuidString)")
        try FileManager.default.createDirectory(at: root, withIntermediateDirectories: true)
    }

    override func tearDownWithError() throws { try FileManager.default.removeItem(at: root) }

    private let camera = SceneCamera(height: 16, dist: 24, side: 2, f: 0.74, width: 960, tall: 720, aim: 0.42)
    private let sheet = Sheet(size: .landscape, origin: Vec3(0, 0, 0), right: Vec3(1, 0, 0), back: Vec3(0, 0, -1), up: Vec3(0, 1, 0))
    private let four: [Thing] = [.die(.rot, 4, 6), .die(.gelb, 11, 12, turn: 0.6), .pawn(.gruen, 18, 7), .pawn(.blau, 25, 13)]
    private let pattern: [Thing] = [.die(.rot, 7, 6, turn: 0.4), .pawn(.blau, 14, 15), .die(.gelb, 23, 8, turn: 0.2)]
    private let copy: [Thing] = [.die(.rot, 7.8, 6.7), .pawn(.blau, 14.6, 5.5), .die(.gelb, 23.6, 9, turn: 0.9)]

    /// Like the app: looks at the picture in memory, writes it as PNG and the depth as raw numbers
    private func record(_ folder: SessionFolder, _ n: Int, _ reason: String, _ things: [Thing], _ learned: [LearnedColor]?, pattern: [Piece]? = nil, light: Light = .day) throws -> (Moment, PixelImage) {
        let image = render(camera, things, light: light, seed: n), depth = renderDepth(camera, things)
        let sight = FrameEyes(image: image, depth: depth, view: SheetView(sheet: sheet, camera: camera.pose)).look(colors: learned, settings: Settings())
        let moment = Moment(number: n, reason: reason, t: Double(n), camera: camera.pose, sheet: sheet, settings: Settings(), learned: learned, pattern: pattern,
                            sight: sight, tracking: "normal", look: CameraLook(exposure: 1 / 60, iso: 200, balance: [2, 1, 1.8], exposureHeld: true, balanceHeld: true))
        try folder.write(moment, png: try XCTUnwrap(PictureFile.png(image)), depth: depth)
        return (moment, image)
    }

    private func session() throws -> SessionFolder {
        let folder = try SessionLibrary(root).create()
        var head = SessionHead(id: folder.id, begun: Date(), app: "1", build: "1", debug: true, system: "iOS 17.0.0", model: "iPhone0,0", demo: true, facts: ["LiDAR: an"])
        head.state = .ended
        try folder.write(head)
        let (first, _) = try record(folder, 1, "Farben gelernt", four, nil)
        let learned = zip(PieceColor.allCases, first.sight!.pieces).map { LearnedColor(color: $0, hue: $1.hue, saturation: $1.saturation) }
        let (stored, _) = try record(folder, 2, "Muster gemerkt", pattern, learned)
        XCTAssertEqual(stored.sight?.pieces.count, 3)
        _ = try record(folder, 3, "Urteil", copy, learned, pattern: stored.sight!.pieces)
        _ = try record(folder, 4, "unklar", copy + [.hand(16, 3)], learned, pattern: stored.sight!.pieces)
        _ = try record(folder, 5, "Problem gemeldet", copy, learned, light: .evening)
        var course = Data()
        for e in [Entry(t: 0.5, kind: .phase, text: "corners → empty"),
                  Entry(t: 2, kind: .measure, text: "Messung", data: ["pieces": .pieces(stored.sight!.pieces), "odd": [], "drift": 0.1, "frames": 5]),
                  Entry(t: 3, kind: .unclear, text: "unklar: Hand", data: ["phase": "rebuild"])] { course += Journal.line(e) }
        try course.write(to: folder.course)
        return folder
    }

    private func run(_ arguments: [String]) throws -> (text: String, report: Report, ok: Bool) {
        var lines: [String] = []
        var report = Report(try Wish(arguments)) { lines.append($0) }
        let ok = report.run()
        return (lines.joined(separator: "\n"), report, ok)
    }

    /// The promise of the whole tool: through PNG and depth file and back every bit is the same
    func testRecomputedIsIdentical() throws {
        let folder = try session()
        for n in 1...5 {
            let moment = try folder.moment(n)
            let image = try XCTUnwrap(PictureReader.read(try XCTUnwrap(folder.picture(of: moment))))
            XCTAssertEqual(replay(moment, image: image, depth: try XCTUnwrap(folder.depth(of: moment))), moment.sight, "\(n)")
        }
        let (text, report, ok) = try run([folder.url.path])
        XCTAssertTrue(ok)
        XCTAssertEqual(report.differing, [])
        XCTAssertEqual(text.components(separatedBy: "= identisch").count - 1, 5, text)
        XCTAssertTrue(text.contains("unklar: Hand"))
        XCTAssertTrue(text.contains("Hand laut LiDAR"))
        XCTAssertTrue(text.contains("blau 9,"), "distance of the judgement: \(text)")
    }

    /// Marks, the look of the empty table and its plane come back from the files, too
    func testFieldOnTheTable() throws {
        let camera = SceneCamera(height: 22, dist: 14, size: SheetSize(width: 30, depth: 22), f: 0.74, width: 960, tall: 720, aim: 0.45), pose = camera.pose
        let marks = zip([Vec2(0, 0), Vec2(30, 0), Vec2(30, 22), Vec2(0, 22)], [PieceColor.gelb, .gruen, .blau, .rot]).map { Thing.pawn($1, $0.x, $0.y, height: 2.5) }
        func picture(_ things: [Thing], _ seed: Int) -> PixelImage { render(camera, marks + things, light: .day, noise: 3, seed: seed, board: Board()) }
        let empty = renderDepth(camera, marks), plane = try XCTUnwrap(fitPlane(empty, camera: pose))
        let found = findMarks(picture([], 1), camera: pose, plane: plane, settings: Settings())
        let field = try placeField(marks: Array(found.prefix(4)), camera: pose, plane: plane).get()
        let view = SheetView(sheet: field.sheet, camera: pose)
        var ground = TableLook(field: field)
        for i in 0..<3 { ground.add(picture([], 10 + i), view: view, field: field) }
        let things: [Thing] = [.die(.rot, 9, 8), .pawn(.gelb, 18, 12)], image = picture(things, 20), depth = renderDepth(camera, marks + things)
        let sight = FrameEyes(image: image, depth: depth, view: view, field: field, look: ground).look(colors: field.learned, settings: Settings())
        let folder = try SessionLibrary(root).create()
        try folder.write(SessionHead(id: folder.id, begun: Date(), app: "1", build: "1", debug: true, system: "iOS 17.0.0", model: "iPhone0,0", demo: true, facts: []))
        try folder.write(Moment(number: 1, reason: "Urteil", t: 1, camera: pose, sheet: field.sheet, settings: Settings(), learned: field.learned, pattern: sight.pieces, sight: sight,
                                tracking: "normal", field: field, ground: ground, plane: plane), png: try XCTUnwrap(PictureFile.png(image)), depth: depth)
        let target = root.appendingPathComponent("bilder"), (text, report, _) = try run([folder.url.path, "--bilder", target.path])
        XCTAssertEqual(report.differing, [])
        for words in ["= identisch", "Hütchen als Ecken: gelb 0,0|0,0", "Leerer Tisch: aus 3 Bildern", "Tischfläche: bekannt", "Hütchen neben dem Soll: 0,"] { XCTAssertTrue(text.contains(words), "\(words) in \(text)") }
        XCTAssertEqual(try FileManager.default.contentsOfDirectory(atPath: target.path).count, 1)
        if let keep = ProcessInfo.processInfo.environment["NACHSPIEL_BILDER"] { try? FileManager.default.copyItem(atPath: target.path, toPath: keep + "-tisch") }
    }

    func testPicturesKeepTheirBytes() throws {
        var random = SceneRandom(3)
        for (w, h) in [(960, 720), (1, 1), (7, 3)] {
            var image = PixelImage(width: w, height: h, pixels: [UInt8](repeating: 255, count: w * h * 4))
            for i in image.pixels.indices where i % 4 != 3 { image.pixels[i] = UInt8(random.next() * 255.99) }
            let url = root.appendingPathComponent("a.png")
            try XCTUnwrap(PictureFile.png(image)).write(to: url)
            XCTAssertEqual(PictureReader.read(url)?.pixels, image.pixels)
        }
        try Data([1, 2, 3]).write(to: root.appendingPathComponent("b.png"))
        XCTAssertNil(PictureReader.read(root.appendingPathComponent("b.png")))
    }

    func testOtherSettingsShowWhatChanges() throws {
        let folder = try session()
        let (text, report, _) = try run([folder.url.path, "--moment", "3", "--set", "minArea=4", "--set", "tolerance=0,5"])
        XCTAssertFalse(text.contains("Verlauf"))
        XCTAssertFalse(text.contains("Moment 2") || text.contains("2: Muster"))
        XCTAssertTrue(text.contains("fehlt jetzt"), text)
        XCTAssertEqual(report.differing, [], "asked for, so no alarm")
    }

    /// If RadarKit computes something else than the app did, the tool says so
    func testNoticesAnotherResult() throws {
        let folder = try session()
        var moment = try folder.moment(2)
        moment.sight!.pieces[0].x += 0.3
        moment.sight!.pieces.removeLast()
        let map = folder.depth(of: moment), png = try Data(contentsOf: folder.picture(of: moment)!)
        try folder.write(moment, png: png, depth: map)
        let (text, report, _) = try run([folder.url.path, "--moment", "2"])
        XCTAssertEqual(report.differing, [2])
        XCTAssertTrue(text.contains("x 7,3") && text.contains("kommt dazu"), text)
    }

    func testRoundingIsNoDifference() {
        var a = Sight(pieces: [Piece(color: .rot, x: 1, y: 2, hue: 359.9999999999)]), b = a
        b.pieces[0].x += 1e-12
        b.pieces[0].hue = 0
        XCTAssertEqual(Comparison(a, b), .rounding)
        XCTAssertEqual(Comparison(a, a), .identical)
        a.raised = true
        XCTAssertEqual(Comparison(a, b), .different(["Hand laut LiDAR fehlt jetzt"]))
    }

    func testDrawsOnThePicture() throws {
        let folder = try session(), target = root.appendingPathComponent("bilder")
        _ = try run([folder.url.path, "--bilder", target.path])
        XCTAssertEqual(try FileManager.default.contentsOfDirectory(atPath: target.path).count, 5)
        let plain = try XCTUnwrap(PictureReader.read(folder.picture(of: try folder.moment(3))!))
        let drawn = try XCTUnwrap(PictureReader.read(target.appendingPathComponent("\(folder.id)-003.png")))
        XCTAssertEqual(drawn.width, 960)
        XCTAssertNotEqual(drawn.pixels, plain.pixels)
        // The cross on the foot of the red die lies where the scene has it
        let foot = camera.see(Vec3(7.8, 6.7, 0)), i = (Int(foot.y.rounded()) * 960 + Int(foot.x.rounded())) * 4
        XCTAssertGreaterThan(drawn.pixels[i], 200)
        XCTAssertLessThan(drawn.pixels[i + 1], 120)
        if let keep = ProcessInfo.processInfo.environment["NACHSPIEL_BILDER"] { try? FileManager.default.copyItem(atPath: target.path, toPath: keep) }
    }

    func testOverviewAndMissingFolder() throws {
        let folder = try session()
        XCTAssertTrue(try run([root.path]).text.contains("\(folder.id)"))
        XCTAssertFalse(try run([root.appendingPathComponent("nothing").path]).ok)
    }

    func testMomentWithoutPicture() throws {
        let folder = try session()
        var moment = try folder.moment(2)
        moment.number = 9
        try folder.write(moment, png: nil, depth: nil)
        XCTAssertTrue(try run([folder.url.path, "--moment", "9"]).text.contains("Ohne Bild"))
    }

    func testNoPicturesIntoARepository() throws {
        let repo = root.appendingPathComponent("repo"), link = root.appendingPathComponent("link")
        try FileManager.default.createDirectory(at: repo.appendingPathComponent(".git"), withIntermediateDirectories: true)
        try FileManager.default.createDirectory(at: repo.appendingPathComponent("a"), withIntermediateDirectories: true)
        try FileManager.default.createSymbolicLink(at: link, withDestinationURL: repo.appendingPathComponent("a"))
        for bad in [repo, repo.appendingPathComponent("a"), repo.appendingPathComponent("a/not/yet/there"), link] {
            XCTAssertThrowsError(try Wish(["x", "--bilder", bad.path]).checkTarget(), bad.path)
        }
        XCTAssertNoThrow(try Wish(["x", "--bilder", root.appendingPathComponent("bilder").path]).checkTarget())
        XCTAssertNoThrow(try Wish(["x"]).checkTarget())
    }

    /// What the player has typed is part of the line, not hidden among the data
    func testTypedWordsAreShown() throws {
        let folder = try session()
        try Journal.line(Entry(t: 1, kind: .problem, text: "Gemeldet: Ort falsch", data: [Entry.typed: "Tisch gewackelt", "phase": "rebuild"])).write(to: folder.course)
        let (text, _, _) = try run([folder.url.path])
        XCTAssertTrue(text.contains("Gemeldet: Ort falsch. Tisch gewackelt\n"), text)
        XCTAssertEqual(text.components(separatedBy: "gewackelt").count, 2, text)
    }

    func testCommandLine() throws {
        let wish = try Wish(["a", "--set", "satMin=0.3", "--moment", "7", "--bilder", "b", "--alles", "--set", "frames=3"])
        XCTAssertEqual(wish.settings, ["satMin": 0.3, "frames": 3])
        XCTAssertEqual([wish.folder, wish.pictures], ["a", "b"])
        XCTAssertEqual(wish.moment, 7)
        XCTAssertTrue(wish.everything)
        for bad in [[], ["a", "b"], ["a", "--set", "nothing=1"], ["a", "--set", "satMin"], ["a", "--moment"], ["a", "--moment", "x"], ["a", "--other"], ["a", "--set", "frames=2.5"]] {
            XCTAssertThrowsError(try Wish(bad), "\(bad)")
        }
    }
}
