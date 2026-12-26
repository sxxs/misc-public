import Foundation
import XCTest
@testable import RadarLog
import RadarScene
import RadarTypes
import RadarVision

final class LogTests: XCTestCase {
    private var root = URL(fileURLWithPath: "/")

    override func setUpWithError() throws {
        root = FileManager.default.temporaryDirectory.appendingPathComponent("RadarLogTests-\(UUID().uuidString)")
        try FileManager.default.createDirectory(at: root, withIntermediateDirectories: true)
    }

    override func tearDownWithError() throws { try FileManager.default.removeItem(at: root) }

    // MARK: Lines

    func testEveryValueSurvivesALine() throws {
        let entry = Entry(t: 12.3456, kind: .measure, text: "Zeile mit \"Zeichen\"\nund Umbruch: äöüß", data: [
            "number": 1.25, "whole": 3, "flag": true, "text": "1", "list": [1, "a", false], "group": ["x": 0.1, "inner": ["y": 2]]])
        let line = Journal.line(entry)
        XCTAssertEqual(line.filter { $0 == 10 }.count, 1, "one entry is one line")
        let back = Journal.read(line)
        XCTAssertEqual(back.first?.t, 12.346)
        XCTAssertEqual(back.first?.data, entry.data)
        XCTAssertEqual(back.first?.text, entry.text)
    }

    func testNumbersJSONCannotHold() {
        let line = Journal.line(Entry(t: 0, kind: .measure, text: "a", data: ["a": .number(.infinity), "b": .number(.nan), "c": .drift(.infinity), "d": .drift(nil)]))
        XCTAssertEqual(Journal.read(line).first?.data, ["a": "inf", "b": "nan", "c": "nicht gefunden", "d": "nicht prüfbar"])
        XCTAssertEqual(Value.number(1e200, digits: 300), .number(1e200))
    }

    func testReadsWhatIsLeftOfABrokenFile() {
        var data = Journal.line(Entry(t: 1, kind: .app, text: "a")) + Data("garbage\n".utf8) + Journal.line(Entry(t: 2, kind: .app, text: "b"))
        data += Journal.line(Entry(t: 3, kind: .app, text: "c")).dropLast(9)
        XCTAssertEqual(Journal.read(data).map(\.text), ["a", "b"])
    }

    func testRepeatedLinesAreCounted() {
        var journal = Journal()
        func add(_ t: Double, _ text: String) -> [String] {
            journal.add(Entry(t: t, kind: .sheet, text: text)).map { "\($0.t) \($0.text) \($0.data?["repeated"]?.description ?? "")" }
        }
        XCTAssertEqual(add(1, "a"), ["1.0 a "])
        XCTAssertEqual(add(2, "a"), [])
        XCTAssertEqual(add(3, "a"), [])
        XCTAssertEqual(add(4, "b"), ["3.0 a 2", "4.0 b "])
        XCTAssertEqual(add(5, "a"), ["5.0 a "], "the same line later is news again")
        // A line that never ends is written down now and then
        XCTAssertEqual((0...10).flatMap { add(6 + Double($0), "a") }, ["16.0 a 11"])
        XCTAssertEqual(journal.close().count, 0)
        XCTAssertEqual(add(17, "a"), [])
        XCTAssertEqual(journal.close().first?.data?["repeated"], 1)
        XCTAssertEqual(journal.close().count, 0)
    }

    func testOtherDataIsAnotherLine() {
        var journal = Journal()
        XCTAssertEqual(journal.add(Entry(t: 1, kind: .tap, text: "a", data: ["n": 1])).count, 1)
        XCTAssertEqual(journal.add(Entry(t: 1, kind: .tap, text: "a", data: ["n": 2])).count, 1)
        XCTAssertEqual(journal.add(Entry(t: 1, kind: .phase, text: "a", data: ["n": 2])).count, 1)
    }

    // MARK: The last seconds

    func testHistoryKeepsTenSecondsAndForgetsWhatIsWritten() throws {
        var history = FrameHistory()
        XCTAssertNil(history.take(at: 0))
        for i in 0..<400 {
            history.add(FrameState(t: Double(i) * 0.05, motion: i < 390 ? 0 : 1.234, pieces: i % 2 == 0 ? "r1" : nil, odd: 0, raised: false, tracking: "normal", cost: 0.0123))
        }
        let entry = try XCTUnwrap(history.take(at: 20))
        XCTAssertEqual(entry.data?["tracking"], "normal", "a column without change is one value")
        XCTAssertEqual(entry.data?["cost"], 12.3)
        let rows = FrameHistory.rows(Journal.read(Journal.line(entry))[0])
        XCTAssertEqual(rows.count, 200)
        XCTAssertEqual(rows.first?["t"], 10)
        XCTAssertEqual(rows.first?["pieces"], "r1")
        XCTAssertEqual(rows.last?["pieces"], "-")
        XCTAssertEqual(rows.last?["motion"], 1.23)
        XCTAssertEqual(rows.last?["tracking"], "normal")
        XCTAssertNil(history.take(at: 20))
        XCTAssertLessThan(Journal.line(entry).count, 6000)
    }

    /// Where the app did not look, nobody may read "no hand"
    func testNotLookedAtIsNotNothing() throws {
        var history = FrameHistory()
        for (i, seen) in [true, false, true].enumerated() {
            history.add(FrameState(t: Double(i), motion: 0, pieces: seen ? "leer" : nil, odd: seen ? 0 : nil, raised: seen ? i == 2 : nil, tracking: "normal", cost: 0))
        }
        let rows = FrameHistory.rows(Journal.read(Journal.line(try XCTUnwrap(history.take(at: 3))))[0])
        XCTAssertEqual(rows.map { $0["odd"] }, [0, "-", 0])
        XCTAssertEqual(rows.map { $0["raised"] }, [false, "-", true])
    }

    func testTypedWordsStayInTheSession() {
        let entry = Entry(t: 1, kind: .problem, text: "Gemeldet: Ort falsch", data: [Entry.typed: "Anna war es", "phase": "rebuild"])
        XCTAssertEqual(Journal.read(Journal.line(entry))[0].full, "Gemeldet: Ort falsch. Anna war es")
        XCTAssertEqual(entry.console, "Gemeldet: Ort falsch {phase rebuild}")
        XCTAssertEqual(Entry(t: 1, kind: .problem, text: "a", data: [Entry.typed: "Anna"]).console, "a")
        XCTAssertEqual(Entry(t: 1, kind: .app, text: "a").full, "a")
    }

    // MARK: Getting stuck

    func testStandstillKeepsAPictureAfterAWhile() {
        var still = Standstill(), lines: [String] = [], moments: [Double] = []
        func see(_ phase: String?, _ note: String, _ judged: Bool = true, from: Double, to: Double) {
            for t in stride(from: from, to: to, by: 0.1) {
                let news = still.saw(phase: phase, note: note, judged: judged, now: t)
                if let line = news.line { lines.append(line) }
                if news.moment { moments.append(t.rounded()) }
            }
        }
        see(nil, "", from: 0, to: 5)
        see("colors", "alt", false, from: 5, to: 6)
        see("colors", "", from: 6, to: 40)
        XCTAssertEqual(lines, [], "an empty sheet is no trouble")
        see("colors", "drei von vier", from: 40, to: 60)
        XCTAssertEqual(lines, ["drei von vier"])
        XCTAssertEqual(moments, [48], "once per reason")
        see("colors", "drei von vier", false, from: 60, to: 80) // somebody moves the pieces
        see("colors", "zu ähnlich", from: 80, to: 90)
        XCTAssertEqual(lines, ["drei von vier", "zu ähnlich"])
        XCTAssertEqual(moments, [48, 80])
        for i in 0..<100 { see("colors", "Grund \(i)", from: 90 + Double(i), to: 90.95 + Double(i)) }
        XCTAssertEqual(moments.count, 3, "never more than three")
        see("pattern", "", from: 200, to: 201)
        see("colors", "", false, from: 201, to: 202)
        see("colors", "drei von vier", from: 202, to: 212)
        XCTAssertEqual(moments.last, 210, "the next time counts anew")
        XCTAssertEqual(moments.count, 4)
    }

    func testAlternatingSentencesDoNotFloodTheLog() {
        var still = Standstill()
        _ = still.saw(phase: "empty", note: "", judged: false, now: 0)
        let lines = (1...100).compactMap { still.saw(phase: "empty", note: $0 % 2 == 0 ? "a" : "b", judged: true, now: Double($0) * 0.05).line }
        XCTAssertLessThanOrEqual(lines.count, 6)
        XCTAssertGreaterThanOrEqual(lines.count, 2)
    }

    // MARK: Settings

    func testSettingsByName() {
        var changed = Settings()
        changed.satMin = 0.3
        changed.frames = 7
        XCTAssertEqual(Settings(values: changed.values), changed)
        XCTAssertEqual(Settings(values: ["satMin": 0.3, "frames": 7, "from a later version": 1]), changed)
        XCTAssertNil(Settings(values: ["frames": 4.5]))
        XCTAssertEqual(Settings().changes(to: changed).map(\.name), ["frames", "satMin"])
        XCTAssertEqual(Settings().changes(to: changed).map(\.new), [7, 0.3])
    }

    // MARK: Moments

    /// Position and picture as on a phone, everything through the files and back: the result must be the same to the last bit
    func testReplayAfterReadingTheFiles() throws {
        let camera = SceneCamera(height: 16, dist: 24, side: 2, f: 0.74, width: 960, tall: 720, aim: 0.42)
        let sheet = Sheet(size: .landscape, origin: Vec3(0, 0, 0), right: Vec3(1, 0, 0), back: Vec3(0, 0, -1), up: Vec3(0, 1, 0))
        let folder = try SessionLibrary(root).create()
        var pose = camera.pose
        pose.transform[12] += 1 / 3 // digits that do not end
        var shifted = sheet
        shifted.origin.x += 1 / 3
        let four: [Thing] = [.die(.rot, 4, 6), .die(.gelb, 11, 12, turn: 0.6), .pawn(.gruen, 18, 7), .pawn(.blau, 25, 13)]
        var learned: [LearnedColor]?
        for (i, things) in [four, [.die(.rot, 7, 6, turn: 0.4), .pawn(.blau, 14, 15)], four + [.hand(16, 3)]].enumerated() {
            let image = render(camera, things, seed: i)
            var depth = renderDepth(camera, things)
            depth.metres[0] = .nan
            depth.confidence[1] = 0
            let sight = FrameEyes(image: image, depth: depth, view: SheetView(sheet: shifted, camera: pose)).look(colors: learned, settings: Settings())
            let moment = Moment(number: i + 1, reason: "Test", t: 1.5, camera: pose, sheet: shifted, settings: Settings(), learned: learned,
                                pattern: sight.pieces, sight: sight, tracking: "normal",
                                look: CameraLook(exposure: 1 / 60, iso: 320, balance: [2.1, 1, 1.7], exposureHeld: true, balanceHeld: false))
            try folder.write(moment, png: Data([1, 2, 3]), depth: depth)

            let back = try folder.moment(i + 1)
            var expected = moment
            expected.picture = "00\(i + 1).png"
            expected.depth = back.depth
            XCTAssertEqual(back, expected)
            let map = try XCTUnwrap(folder.depth(of: back))
            XCTAssertEqual(map.metres.map(\.bitPattern), depth.metres.map(\.bitPattern))
            XCTAssertEqual(map.confidence, depth.confidence)
            XCTAssertEqual(replay(back, image: image, depth: map), sight)
            XCTAssertEqual(sight.raised, i == 2)
            if i == 0 {
                XCTAssertEqual(sight.pieces.count, 4)
                learned = zip(PieceColor.allCases, sight.pieces).map { LearnedColor(color: $0, hue: $1.hue, saturation: $1.saturation) }
            } else if i == 1 {
                XCTAssertEqual(sight.pieces.map(\.color), [.rot, .blau])
                var strict = Settings()
                strict.minArea = 100
                XCTAssertEqual(replay(back, image: image, depth: map, settings: strict).pieces, [], "other settings, other result")
            }
        }
        XCTAssertEqual(folder.momentNumbers(), [1, 2, 3])
        XCTAssertEqual(folder.info.moments, 3)
    }

    /// The bare table: field, learned look and plane go through the file, too
    func testReplayOnTheTable() throws {
        let camera = SceneCamera(height: 22, dist: 14, size: SheetSize(width: 30, depth: 22), f: 0.74, width: 960, tall: 720, aim: 0.45), pose = camera.pose
        let marks = zip([Vec2(0, 0), Vec2(30, 0), Vec2(30, 22), Vec2(0, 22)], [PieceColor.gelb, .gruen, .blau, .rot]).map { Thing.pawn($1, $0.x, $0.y, height: 2.5) }
        func picture(_ things: [Thing], _ seed: Int) -> PixelImage { render(camera, marks + things, light: .day, noise: 3, seed: seed, board: Board()) }
        let plane = try XCTUnwrap(fitPlane(renderDepth(camera, marks), camera: pose))
        let empty = picture([], 1), found = findMarks(empty, camera: pose, plane: plane, settings: Settings())
        let field = try placeField(marks: Array(found.prefix(4)), camera: pose, plane: plane).get()
        var ground = TableLook(field: field)
        let view = SheetView(sheet: field.sheet, camera: pose)
        for i in 0..<3 { ground.add(picture([], 10 + i), view: view, field: field) }

        let things: [Thing] = [.die(.rot, 9, 8), .pawn(.gelb, 18, 12)], image = picture(things, 20), depth = renderDepth(camera, marks + things)
        let sight = FrameEyes(image: image, depth: depth, view: view, field: field, look: ground).look(colors: field.learned, settings: Settings())
        XCTAssertEqual(Set(sight.pieces.map(\.color)), [.rot, .gelb])
        let folder = try SessionLibrary(root).create()
        let moment = Moment(number: 1, reason: "Urteil", t: 1, camera: pose, sheet: field.sheet, settings: Settings(), learned: field.learned, pattern: nil, sight: sight,
                            tracking: "normal", field: field, ground: ground, plane: plane)
        try folder.write(moment, png: Data([1]), depth: depth)
        let back = try folder.moment(1)
        XCTAssertEqual(back.field, field)
        XCTAssertEqual(back.ground, ground)
        XCTAssertEqual(back.plane, plane)
        XCTAssertEqual(replay(back, image: image, depth: folder.depth(of: back)), sight)
        XCTAssertEqual(eyes(back, image: image, depth: nil)?.drift() ?? 9, 0, accuracy: 0.5)
    }

    /// Sessions of version 0.2 know nothing of fields
    func testReadsFormatOne() throws {
        let folder = try SessionLibrary(root).create(), camera = SceneCamera(height: 16, dist: 24, f: 0.74, width: 960, tall: 720, aim: 0.42)
        let sheet = Sheet(size: .landscape, origin: Vec3(0, 0, 0), right: Vec3(1, 0, 0), back: Vec3(0, 0, -1), up: Vec3(0, 1, 0))
        try folder.write(Moment(number: 1, reason: "Farben gelernt", t: 0, camera: camera.pose, sheet: sheet, settings: Settings(), learned: nil, pattern: nil, sight: nil, tracking: "normal"), png: nil, depth: nil)
        let file = folder.moments.appendingPathComponent("001.json")
        var json = try XCTUnwrap(JSONSerialization.jsonObject(with: Data(contentsOf: file)) as? [String: Any])
        json["format"] = 1
        var settings = try XCTUnwrap(json["settings"] as? [String: Any])
        for name in ["groundDistance", "markRadius", "helpLevel"] { settings[name] = nil }
        json["settings"] = settings
        XCTAssertNil(json["field"]); XCTAssertNil(json["ground"]); XCTAssertNil(json["plane"])
        try JSONSerialization.data(withJSONObject: json).write(to: file)
        let back = try folder.moment(1)
        XCTAssertEqual([back.format, back.settings == Settings() ? 1 : 0], [1, 1])
        XCTAssertNil(back.field)
        XCTAssertEqual(replay(back, image: render(camera, [.die(.rot, 9, 8)]), depth: nil).pieces.count, 1)
    }

    func testNothingToSeeWithoutSheetOrWithAnotherPicture() {
        let pose = SceneCamera(width: 40, tall: 30).pose
        var moment = Moment(number: 1, reason: "a", t: 0, camera: pose, sheet: nil, settings: Settings(), learned: nil, pattern: nil, sight: nil, tracking: "normal")
        let image = PixelImage(width: 40, height: 30, pixels: [UInt8](repeating: 200, count: 4800))
        XCTAssertEqual(replay(moment, image: image, depth: nil), Sight())
        moment.sheet = Sheet(size: .landscape, origin: Vec3(0, 0, 0), right: Vec3(1, 0, 0), back: Vec3(0, 0, -1), up: Vec3(0, 1, 0))
        XCTAssertEqual(replay(moment, image: PixelImage(width: 20, height: 60, pixels: image.pixels), depth: nil), Sight())
    }

    /// Without pictures there is still the JSON; settings of another version and odd numbers do not spoil it
    func testMomentWithoutPictures() throws {
        let folder = try SessionLibrary(root).create()
        var pose = SceneCamera().pose
        pose.fx = .nan
        let moment = Moment(number: 4, reason: "Urteil", t: 0, camera: pose, sheet: nil, settings: Settings(), learned: nil, pattern: nil, sight: nil, tracking: "normal")
        try folder.write(moment, png: nil, depth: nil)
        let file = folder.moments.appendingPathComponent("004.json")
        var json = try XCTUnwrap(JSONSerialization.jsonObject(with: Data(contentsOf: file)) as? [String: Any])
        var settings = try XCTUnwrap(json["settings"] as? [String: Any])
        settings["satMin"] = nil
        settings["later"] = 3
        json["settings"] = settings
        try JSONSerialization.data(withJSONObject: json).write(to: file)
        let back = try folder.moment(4)
        XCTAssertEqual(back.settings, Settings())
        XCTAssertTrue(back.camera.fx.isNaN)
        XCTAssertNil(folder.picture(of: back))
        XCTAssertNil(folder.depth(of: back))
    }

    func testNamesDoNotLeadOutOfTheFolder() throws {
        let folder = try SessionLibrary(root).create()
        var moment = Moment(number: 1, reason: "a", t: 0, camera: SceneCamera().pose, sheet: nil, settings: Settings(), learned: nil, pattern: nil, sight: nil, tracking: "")
        moment.picture = "../../../etc/passwd"
        XCTAssertEqual(folder.picture(of: moment)?.path, folder.moments.appendingPathComponent("passwd").path)
    }

    // MARK: Sessions

    private func head(_ id: String) -> SessionHead {
        SessionHead(id: id, begun: Date(timeIntervalSince1970: 1000), app: "1", build: "2", debug: true, system: "iOS 17", model: "iPhone0,0", demo: false, facts: ["LiDAR: an"])
    }

    func testOverviewOfASession() throws {
        let folder = try SessionLibrary(root).create()
        var head = head(folder.id)
        try folder.write(head)
        try (Journal.line(Entry(t: 1, kind: .app, text: "a")) + Journal.line(Entry(t: 8.5, kind: .app, text: "b"))).write(to: folder.course)
        var info = folder.info
        XCTAssertEqual(info.entries, 2)
        XCTAssertEqual(info.duration, 8.5)
        XCTAssertEqual(info.begun, head.begun)
        XCTAssertGreaterThan(info.bytes, 50)
        XCTAssertFalse(info.endedProperly)
        for (state, proper) in [(SessionHead.State.background, true), (.ended, true), (.broken, false)] {
            head.state = state
            head.duration = 9
            try folder.write(head)
            info = folder.info
            XCTAssertEqual(info.endedProperly, proper, "\(state)")
            XCTAssertEqual(info.duration, 9)
        }
        XCTAssertEqual(folder.readHead(), head)
    }

    func testOldestSessionsGoFirst() throws {
        let library = SessionLibrary(root)
        try Data([1]).write(to: root.appendingPathComponent("else.txt"))
        var ids: [String] = []
        for _ in 0..<12 {
            let folder = try library.create()
            ids.append(folder.id)
            try Data(count: 1000).write(to: folder.course)
        }
        XCTAssertEqual(library.folders().map(\.id), ids, "ten comes after nine")
        XCTAssertTrue(ids[0].hasPrefix("0001-") && ids[11].hasPrefix("0012-"))
        XCTAssertEqual(library.prune(sessions: 20, bytes: 20_000, keeping: nil), 12_000)
        XCTAssertEqual(library.prune(sessions: 10, bytes: 20_000, keeping: nil), 10_000)
        XCTAssertEqual(library.folders().map(\.id), Array(ids[2...]))
        XCTAssertEqual(library.prune(sessions: 10, bytes: 3500, keeping: ids[2]), 3000)
        XCTAssertEqual(library.folders().map(\.id), [ids[2], ids[10], ids[11]])
        XCTAssertEqual(library.prune(sessions: 0, bytes: 0, keeping: ids[11]), 1000)
        XCTAssertTrue(try library.create().id.hasPrefix("0013-"))
    }
}
