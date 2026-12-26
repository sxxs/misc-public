import Foundation

/// Turns entries into lines and counts repeated ones instead of writing them again and again
public struct Journal: Sendable {
    /// s after which repetitions are written down although they go on: the app might not live to see their end
    private static let patience = 10.0

    private var last: Entry?
    private var repeats = 0, since = 0.0, latest = 0.0

    public init() {}

    /// What has to be written now, in this order
    public mutating func add(_ entry: Entry) -> [Entry] {
        if let last, last.kind == entry.kind, last.text == entry.text, last.data == entry.data {
            if repeats == 0 { since = entry.t }
            repeats += 1
            latest = entry.t
            return latest - since >= Self.patience ? close() : []
        }
        let before = close()
        last = entry
        return before + [entry]
    }

    /// The repetitions counted so far
    public mutating func close() -> [Entry] {
        guard repeats > 0, var entry = last else { return [] }
        entry.t = latest
        entry.data = (entry.data ?? [:]).merging(["repeated": .number(Double(repeats))]) { $1 }
        repeats = 0
        return [entry]
    }

    private static let encoder: JSONEncoder = {
        let e = JSONEncoder()
        e.outputFormatting = [.sortedKeys, .withoutEscapingSlashes]
        return e
    }()

    /// One line with its end
    public static func line(_ entry: Entry) -> Data {
        var e = entry
        e.t = (e.t * 1000).rounded() / 1000 + 0 // no "-0"
        guard let data = try? encoder.encode(e) else { return Data() }
        return data + [10]
    }

    /// Lines that cannot be read are left out: the last one is cut off when the app was killed while writing
    public static func read(_ data: Data) -> [Entry] {
        let decoder = JSONDecoder()
        return data.split(separator: 10).compactMap { try? decoder.decode(Entry.self, from: $0) }
    }
}

/// One picture in a few numbers
public struct FrameState: Equatable, Sendable {
    /// s
    public var t: Double
    /// percent of the sheet
    public var motion: Double
    /// Seen pieces, such as "r1 gn2"; "?" stands for a piece without a colour; nil if the app did not look
    public var pieces: String?
    /// nil if the app did not look: that is not the same as "nothing there"
    public var odd: Int?
    public var raised: Bool?
    public var tracking: String
    /// Time it took to compute, s
    public var cost: Double
    public init(t: Double, motion: Double, pieces: String?, odd: Int?, raised: Bool?, tracking: String, cost: Double) {
        self.t = t; self.motion = motion; self.pieces = pieces; self.odd = odd; self.raised = raised; self.tracking = tracking; self.cost = cost
    }
}

/// The last seconds, written down only when something goes wrong
public struct FrameHistory: Sendable {
    public static let text = "Vorlauf"
    public static let columns = ["t", "motion", "pieces", "odd", "raised", "tracking", "cost"]

    private let seconds: Double
    private var states: [FrameState] = []
    public init(seconds: Double = 10) { self.seconds = seconds }

    public mutating func add(_ state: FrameState) {
        if let first = states.first, state.t - first.t > seconds {
            states.removeFirst(states.firstIndex { state.t - $0.t <= seconds } ?? states.count)
        }
        states.append(state)
    }

    /// One entry with a column per value, and an empty memory: nothing is written twice.
    /// A column in which nothing changes is a single value instead of a list.
    public mutating func take(at t: Double) -> Entry? {
        defer { states = [] }
        states.removeAll { t - $0.t > seconds }
        guard !states.isEmpty else { return nil }
        func column(_ value: (FrameState) -> Value) -> Value {
            let all = states.map(value)
            return all.allSatisfy { $0 == all[0] } ? all[0] : .list(all)
        }
        return Entry(t: t, kind: .performance, text: Self.text, data: [
            "count": .number(Double(states.count)),
            "t": .list(states.map { .number($0.t, digits: 2) }),
            "motion": column { .number($0.motion, digits: 2) },
            "pieces": column { .text($0.pieces ?? "-") },
            "odd": column { $0.odd.map { .number(Double($0)) } ?? "-" },
            "raised": column { $0.raised.map(Value.flag) ?? "-" },
            "tracking": column { .text($0.tracking) },
            "cost": column { .number($0.cost * 1000, digits: 1) }])
    }

    /// The columns of such an entry as rows again
    public static func rows(_ entry: Entry) -> [[String: Value]] {
        guard entry.text == text, let data = entry.data, case .list(let times)? = data["t"] else { return [] }
        return times.indices.map { i in
            var row: [String: Value] = [:]
            for name in columns {
                if case .list(let all)? = data[name] { row[name] = i < all.count ? all[i] : nil } else { row[name] = data[name] }
            }
            return row
        }
    }
}
