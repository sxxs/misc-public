import Foundation
import RadarTypes

/// Pairs wanted and found places so that the sum of the distances is smallest.
/// Returns [wanted index, found index], as many pairs as the smaller list has, in the order of the smaller list.
/// Hungarian method instead of trying every order as the web version does: a colourful table may show dozens of blobs.
public func assign(_ want: [Vec2], _ have: [Vec2]) -> [(want: Int, have: Int)] {
    if want.count > have.count { return assign(have, want).map { (want: $0.have, have: $0.want) } }
    let n = want.count, m = have.count
    guard n > 0 else { return [] }
    func cost(_ i: Int, _ j: Int) -> Double {
        let d = hypot(want[i].x - have[j].x, want[i].y - have[j].y)
        return d.isFinite ? d : 1e9
    }
    // row 0 and column 0 are helpers, so everything counts from 1
    var u = [Double](repeating: 0, count: n + 1), v = [Double](repeating: 0, count: m + 1)
    var rowOf = [Int](repeating: 0, count: m + 1), way = [Int](repeating: 0, count: m + 1)
    for i in 1...n {
        rowOf[0] = i
        var column = 0
        var slack = [Double](repeating: .infinity, count: m + 1), used = [Bool](repeating: false, count: m + 1)
        repeat {
            used[column] = true
            let row = rowOf[column]
            var delta = Double.infinity, next = 0
            for j in 1...m where !used[j] {
                let c = cost(row - 1, j - 1) - u[row] - v[j]
                if c < slack[j] { slack[j] = c; way[j] = column }
                if slack[j] < delta { delta = slack[j]; next = j }
            }
            for j in 0...m {
                if used[j] { u[rowOf[j]] += delta; v[j] -= delta } else { slack[j] -= delta }
            }
            column = next
        } while rowOf[column] != 0
        repeat {
            let before = way[column]
            rowOf[column] = rowOf[before]
            column = before
        } while column != 0
    }
    return (1...m).filter { rowOf[$0] != 0 }.map { (want: rowOf[$0] - 1, have: $0 - 1) }.sorted { $0.want < $1.want }
}

func place(_ p: Piece) -> Vec2 { Vec2(p.x, p.y) }

/// Why several frames give no result
public enum Trouble: Error, Equatable, Sendable {
    /// a hand or the table edge in most frames
    case odd
    /// the frames contradict each other
    case unsteady

    public var text: String {
        switch self {
        case .odd: "Hand oder Blattkante im Bild."
        case .unsteady: "Die Erkennung schwankt."
        }
    }
}

/// Several frames of the same scene give one result, or none: this never guesses
public func combine(_ frames: [Sight]) -> Result<[Piece], Trouble> {
    let most = frames.count / 2 + 1
    guard !frames.isEmpty else { return .failure(.unsteady) }
    if frames.filter(\.blocked).count >= most { return .failure(.odd) }
    var groups: [(key: [String], frames: [Sight])] = []
    for f in frames {
        let key = f.pieces.map { $0.color?.rawValue ?? "" }.sorted()
        if let i = groups.firstIndex(where: { $0.key == key }) { groups[i].frames.append(f) } else { groups.append((key, [f])) }
    }
    var same = groups[0].frames
    for g in groups where g.frames.count > same.count { same = g.frames }
    guard same.count >= most else { return .failure(.unsteady) }

    var all = same[0].pieces.map { [$0] }
    for f in same.dropFirst() {
        for color in Set(f.pieces.map(\.color)) {
            let a = all.indices.filter { all[$0][0].color == color }, b = f.pieces.filter { $0.color == color }
            for pair in assign(a.map { place(all[$0][0]) }, b.map(place)) { all[a[pair.want]].append(b[pair.have]) }
        }
    }
    return .success(all.map { seen in
        var p = seen[0]
        p.x = median(seen.map(\.x))
        p.y = median(seen.map(\.y))
        p.covered = seen.filter(\.covered).count * 2 > seen.count
        let heights = seen.compactMap(\.measuredHeight)
        p.measuredHeight = heights.isEmpty ? nil : median(heights)
        return p
    })
}

private func median(_ values: [Double]) -> Double {
    let s = values.sorted(), h = s.count / 2
    return s.count % 2 == 1 ? s[h] : (s[h - 1] + s[h]) / 2
}

public enum Trend: String, Codable, Sendable { case warmer, colder, same }

/// Seen from the front edge of the field, "vorn" while it is aligned. The phone may stand at any side, so it is no landmark.
public enum Direction: String, Codable, Sendable {
    case left, right, away, closer

    init(from: Vec2, to: Vec2) {
        let x = to.x - from.x, y = to.y - from.y
        self = abs(x) >= abs(y) ? (x < 0 ? .left : .right) : (y < 0 ? .closer : .away)
    }

    public var text: String {
        switch self {
        case .left: "weiter nach links"
        case .right: "weiter nach rechts"
        case .away: "weiter weg von der vorderen Kante"
        case .closer: "näher zur vorderen Kante"
        }
    }
}

public struct Verdict: Equatable, Sendable {
    public struct Item: Equatable, Sendable {
        public var color: PieceColor
        public var x, y: Double
        /// a piece too many, or of a colour that is not in the pattern
        public var extra: Bool
        public var hit: Bool
        /// cm to the wanted place, nil if there is none
        public var distance: Double?
        /// There is news about this piece: it has been moved, or it is judged differently than when it was last heard
        public var moved: Bool
        /// Compared with what was last heard of it, nil without such a distance
        public var trend: Trend?
        /// Where it has to go, along the longer axis; nil for hits and for pieces without a place
        public var direction: Direction?
        public init(color: PieceColor, x: Double, y: Double, extra: Bool, hit: Bool, distance: Double?, moved: Bool = true,
                    trend: Trend? = nil, direction: Direction? = nil) {
            self.color = color; self.x = x; self.y = y; self.extra = extra; self.hit = hit; self.distance = distance
            self.moved = moved; self.trend = trend; self.direction = direction
        }
    }
    /// from left to right as they lie on the sheet
    public var items: [Item]
    public var missing: [PieceColor]
    public var won: Bool
    public init(items: [Item], missing: [PieceColor], won: Bool) { self.items = items; self.missing = missing; self.won = won }

    /// "Grün: weiter nach links." for the moved piece that is farthest off, nil if there is none or no clear name for it
    public var hint: String? { hint(all: false) }

    /// `all`: also for pieces that rest
    func hint(all: Bool) -> String? {
        let wrong = items.filter { (all || $0.moved) && $0.direction != nil }
        guard let far = wrong.max(by: { ($0.distance ?? 0) < ($1.distance ?? 0) }), let way = far.direction else { return nil }
        let info = ColorInfo.of(far.color)
        // Whoever has moved one green piece knows which one is meant
        if wrong.filter({ $0.color == far.color }).count == 1 { return "\(capital(info.name)): \(way.text)." }
        let others = items.filter { $0.color == far.color && ($0.x, $0.y) != (far.x, far.y) }
        let clear = 2.0 // cm
        let which = others.allSatisfy { $0.x - far.x > clear } ? "linke" : others.allSatisfy { far.x - $0.x > clear } ? "rechte"
            : others.allSatisfy { $0.y - far.y > clear } ? "vordere" : others.allSatisfy { far.y - $0.y > clear } ? "hintere" : nil
        return which.map { "Das \($0) \(info.many) Teil: \(way.text)." }
    }

    /// "Rot 0,8 cm Treffer, blau 9,5 cm, gelb zu viel, grün fehlt."
    public var text: String {
        let found = items.map { item in
            let name = ColorInfo.of(item.color).name
            guard let d = item.distance else { return "\(name) zu viel" }
            return "\(name) \(decimal(d)) cm\(item.hit ? " Treffer" : "")"
        }
        let all = (found + missing.map { "\(ColorInfo.of($0).name) fehlt" }).joined(separator: ", ")
        return "\(capital(all))."
    }

    /// Finds out what is news compared with `heard`, the pieces as they were when each of them last sounded.
    /// Returns the same for the next time: many small pushes add up until they are heard.
    mutating func compare(with heard: [Item]) -> [Item] {
        var next = items
        for color in Set(items.map(\.color)) {
            let new = items.indices.filter { items[$0].color == color }, old = heard.filter { $0.color == color }
            let pairs = assign(old.map { Vec2($0.x, $0.y) }, new.map { Vec2(items[$0].x, items[$0].y) })
            for pair in pairs {
                let i = new[pair.have], a = old[pair.want], b = items[i]
                // Among pieces of one colour a move can give the wanted place of one that rests to another
                let shift = a.distance.flatMap { a in b.distance.map { $0 - a } }
                items[i].moved = hypot(a.x - b.x, a.y - b.y) > Self.move || abs(shift ?? 0) > Self.move || a.hit != b.hit || a.extra != b.extra
                items[i].trend = shift.map { abs($0) < Self.even ? .same : $0 < 0 ? .warmer : .colder }
                next[i] = items[i].moved ? items[i] : a
            }
        }
        return next
    }

    /// cm: more than the measurement wavers, less than anybody moves a piece on purpose
    static let move = 0.7
    /// cm: a smaller change of the distance is neither warmer nor colder
    static let even = 0.5
}

func capital(_ s: String) -> String { "\(s.prefix(1).uppercased())\(s.dropFirst())" }

public func judge(pattern: [Piece], found: [Piece], tolerance: Double) -> Verdict {
    var items: [Verdict.Item] = [], missing: [PieceColor] = []
    for color in PieceColor.allCases {
        let want = pattern.filter { $0.color == color }, have = found.filter { $0.color == color }
        let pairs = assign(want.map(place), have.map(place))
        for (j, p) in have.enumerated() {
            if let pair = pairs.first(where: { $0.have == j }) {
                let w = want[pair.want], d = hypot(w.x - p.x, w.y - p.y)
                items.append(.init(color: color, x: p.x, y: p.y, extra: false, hit: d <= tolerance, distance: d,
                                   direction: d <= tolerance ? nil : Direction(from: place(p), to: place(w))))
            } else {
                items.append(.init(color: color, x: p.x, y: p.y, extra: true, hit: false, distance: nil))
            }
        }
        missing += Array(repeating: color, count: want.count - pairs.count)
    }
    let ordered = items.enumerated().sorted { ($0.element.x, $0.offset) < ($1.element.x, $1.offset) }.map(\.element)
    return Verdict(items: ordered, missing: missing, won: !pattern.isEmpty && missing.isEmpty && ordered.allSatisfy(\.hit))
}

/// "Gemerkt: zwei rote, ein gelbes."
public func rememberText(_ pieces: [Piece]) -> String {
    let list = PieceColor.allCases.compactMap { color -> String? in
        let n = pieces.filter { $0.color == color }.count
        return n > 0 ? ColorInfo.of(color).wording(n) : nil
    }
    return "Gemerkt: \(list.joined(separator: ", "))."
}

/// "Grün fehlt.", "Rot und blau fehlen.", "Zwei rote und ein grünes fehlen."
public func missingText(_ colors: [PieceColor]) -> String {
    let groups = PieceColor.allCases.map { color in (color, colors.filter { $0 == color }.count) }.filter { $0.1 > 0 }
    let single = groups.allSatisfy { $0.1 == 1 }
    let names = groups.map { single ? ColorInfo.of($0.0).name : ColorInfo.of($0.0).wording($0.1) }
    guard let last = names.last else { return "" }
    let list = names.count == 1 ? last : "\(names.dropLast().joined(separator: ", ")) und \(last)"
    return "\(capital(list)) \(colors.count == 1 ? "fehlt" : "fehlen")."
}
