import Foundation
import RadarTypes

/// sitzung.json: what does not change during a session, and how it ended
public struct SessionHead: Codable, Equatable, Sendable {
    public enum State: String, Codable, Sendable {
        case running
        /// iOS may end an app in the background at any time without a word
        case background
        case ended
        /// Found by the next start: the app was gone while it was in front
        case broken
    }

    public var format = 1
    public var id: String
    public var begun: Date
    public var app, build: String
    public var debug: Bool
    public var system: String
    /// Type of the hardware such as iPhone18,1, never the name somebody gave the device
    public var model: String
    public var demo: Bool
    public var facts: [String]
    public var state = State.running
    /// s, written at the end
    public var duration: Double?

    public init(id: String, begun: Date, app: String, build: String, debug: Bool, system: String, model: String, demo: Bool, facts: [String]) {
        self.id = id; self.begun = begun; self.app = app; self.build = build; self.debug = debug
        self.system = system; self.model = model; self.demo = demo; self.facts = facts
    }
}

public struct SessionInfo: Identifiable, Hashable, Sendable {
    public var id: String
    public var begun: Date
    /// s
    public var duration: Double
    public var entries, moments, bytes: Int
    /// false only if the app was gone while it was in front
    public var endedProperly: Bool
    public var demo: Bool
    /// The session that is being recorded right now
    public var running = false

    public init(id: String, begun: Date, duration: Double, entries: Int, moments: Int, bytes: Int, endedProperly: Bool, demo: Bool, running: Bool = false) {
        self.id = id; self.begun = begun; self.duration = duration; self.entries = entries; self.moments = moments
        self.bytes = bytes; self.endedProperly = endedProperly; self.demo = demo; self.running = running
    }
}

/// The files of one session
public struct SessionFolder: Sendable {
    public let url: URL
    public init(_ url: URL) { self.url = url }

    public var id: String { url.lastPathComponent }
    public var head: URL { url.appendingPathComponent("sitzung.json") }
    public var course: URL { url.appendingPathComponent("verlauf.jsonl") }
    public var moments: URL { url.appendingPathComponent("momente") }

    private static var encoder: JSONEncoder {
        let e = JSONEncoder()
        e.outputFormatting = [.prettyPrinted, .sortedKeys, .withoutEscapingSlashes]
        e.dateEncodingStrategy = .iso8601
        // One odd number must not cost the whole moment
        e.nonConformingFloatEncodingStrategy = .convertToString(positiveInfinity: "inf", negativeInfinity: "-inf", nan: "nan")
        return e
    }
    private static var decoder: JSONDecoder {
        let d = JSONDecoder()
        d.dateDecodingStrategy = .iso8601
        d.nonConformingFloatDecodingStrategy = .convertFromString(positiveInfinity: "inf", negativeInfinity: "-inf", nan: "nan")
        return d
    }

    public func readHead() -> SessionHead? {
        (try? Data(contentsOf: head)).flatMap { try? Self.decoder.decode(SessionHead.self, from: $0) }
    }

    public func write(_ new: SessionHead) throws { try Self.encoder.encode(new).write(to: head, options: .atomic) }

    public func entries() -> [Entry] { (try? Data(contentsOf: course)).map(Journal.read) ?? [] }

    // MARK: Moments

    private static func name(_ number: Int) -> String { String(format: "%03d", number) }

    /// Numbers of the complete ones, in order
    public func momentNumbers() -> [Int] {
        let files = (try? FileManager.default.contentsOfDirectory(at: moments, includingPropertiesForKeys: nil)) ?? []
        return files.filter { $0.pathExtension == "json" }.compactMap { Int($0.deletingPathExtension().lastPathComponent) }.sorted()
    }

    public func moment(_ number: Int) throws -> Moment {
        try Self.decoder.decode(Moment.self, from: Data(contentsOf: moments.appendingPathComponent("\(Self.name(number)).json")))
    }

    /// Writes the files of a moment and fills in their names. The JSON comes last, so whatever has one is complete.
    /// Returns the number of bytes.
    @discardableResult
    public func write(_ moment: Moment, png: Data?, depth: DepthMap?) throws -> Int {
        try FileManager.default.createDirectory(at: moments, withIntermediateDirectories: true)
        var moment = moment, bytes = 0
        let name = Self.name(moment.number)
        func save(_ data: Data, _ file: String) throws -> String {
            try data.write(to: moments.appendingPathComponent(file), options: .atomic)
            bytes += data.count
            return file
        }
        moment.picture = try png.map { try save($0, "\(name).png") }
        moment.depth = try depth.map { map in
            DepthFile(width: map.width, height: map.height, metres: try save(Self.raw(map.metres), "\(name)-tiefe.f32"),
                      confidence: map.confidence.isEmpty ? nil : try save(Data(map.confidence), "\(name)-sicherheit.u8"))
        }
        _ = try save(Self.encoder.encode(moment), "\(name).json")
        return bytes
    }

    /// Names come out of a file, so they must not lead out of the folder
    private func file(_ name: String) -> URL { moments.appendingPathComponent(URL(fileURLWithPath: name).lastPathComponent) }

    public func picture(of moment: Moment) -> URL? { moment.picture.map(file) }

    /// nil if none was kept or its size is wrong
    public func depth(of moment: Moment) -> DepthMap? {
        guard let d = moment.depth, d.width > 0, d.height > 0, let raw = try? Data(contentsOf: file(d.metres)), raw.count == d.width * d.height * 4 else { return nil }
        let confidence = d.confidence.flatMap { try? Data(contentsOf: file($0)) }.map { [UInt8]($0) } ?? []
        guard confidence.isEmpty == (d.confidence == nil) else { return nil }
        return DepthMap(width: d.width, height: d.height, metres: Self.floats(raw), confidence: confidence)
    }

    static func raw(_ values: [Float]) -> Data {
        values.map { $0.bitPattern.littleEndian }.withUnsafeBytes { Data($0) }
    }

    static func floats(_ data: Data) -> [Float] {
        let bytes = [UInt8](data)
        return bytes.withUnsafeBytes { raw in
            (0..<bytes.count / 4).map { Float(bitPattern: UInt32(littleEndian: raw.loadUnaligned(fromByteOffset: 4 * $0, as: UInt32.self))) }
        }
    }

    // MARK: Overview

    public var bytes: Int {
        let files = FileManager.default.enumerator(at: url, includingPropertiesForKeys: [.fileSizeKey])
        var sum = 0
        while let file = files?.nextObject() as? URL { sum += (try? file.resourceValues(forKeys: [.fileSizeKey]))?.fileSize ?? 0 }
        return sum
    }

    public var info: SessionInfo {
        let head = readHead(), course = (try? Data(contentsOf: course)) ?? Data()
        let last = Journal.read(Data(course.suffix(100_000))).last?.t ?? 0
        return SessionInfo(id: id, begun: head?.begun ?? .distantPast, duration: head?.duration ?? last, entries: course.lazy.filter { $0 == 10 }.count,
                           moments: momentNumbers().count, bytes: bytes, endedProperly: head.map { $0.state != .broken && $0.state != .running } ?? false,
                           demo: head?.demo ?? false)
    }
}

/// The folder that holds all sessions
public struct SessionLibrary: Sendable {
    public let root: URL
    public init(_ root: URL) { self.root = root }

    /// Oldest first: the names begin with a number
    public func folders() -> [SessionFolder] {
        let all = (try? FileManager.default.contentsOfDirectory(at: root, includingPropertiesForKeys: nil)) ?? []
        return all.filter { Self.number($0.lastPathComponent) != nil && $0.hasDirectoryPath }
            .sorted { (Self.number($0.lastPathComponent)!, $0.lastPathComponent) < (Self.number($1.lastPathComponent)!, $1.lastPathComponent) }
            .map(SessionFolder.init)
    }

    private static func number(_ name: String) -> Int? {
        let parts = name.split(separator: "-")
        return parts.count == 2 ? Int(parts[0]) : nil
    }

    /// An empty folder with a name that no other session has, not even on another phone
    public func create() throws -> SessionFolder {
        let number = (folders().last.flatMap { Self.number($0.id) } ?? 0) + 1
        let tail = String((0..<4).map { _ in "abcdefghkmnpqrstuvwxyz23456789".randomElement()! })
        let folder = SessionFolder(root.appendingPathComponent(String(format: "%04d-", number) + tail, isDirectory: true))
        try FileManager.default.createDirectory(at: folder.url, withIntermediateDirectories: true)
        return folder
    }

    /// Deletes the oldest sessions until both limits are kept, but never `keeping`. Returns the bytes that are left.
    @discardableResult
    public func prune(sessions: Int, bytes limit: Int, keeping: String?) -> Int {
        var left = folders().map { ($0, $0.bytes) }, sum = left.reduce(0) { $0 + $1.1 }
        while left.count > sessions || sum > limit, let i = left.firstIndex(where: { $0.0.id != keeping }) {
            let (folder, size) = left.remove(at: i)
            if (try? FileManager.default.removeItem(at: folder.url)) != nil { sum -= size }
        }
        return sum
    }
}
