import Foundation
import RadarTypes

/// One line of the course of a session
public struct Entry: Codable, Equatable, Sendable {
    public enum Kind: String, Codable, CaseIterable, Sendable {
        case app, camera, tracking, phase, sheet, colors, measure, verdict, unclear, sound, tap, setting, performance, problem, error

        /// Has to be on the disk before anything else happens: these lines explain what went wrong
        public var urgent: Bool {
            switch self {
            case .tap, .phase, .verdict, .unclear, .problem, .error: true
            default: false
            }
        }
    }

    /// s since the session began; negative for what was noted shortly before
    public var t: Double
    public var kind: Kind
    /// German sentence for people
    public var text: String
    /// The same as numbers, for tools
    public var data: [String: Value]?
    public init(t: Double, kind: Kind, text: String, data: [String: Value]? = nil) {
        self.t = t; self.kind = kind; self.text = text; self.data = data
    }

    /// Key in `data` for what the player has typed. It may name people, so it belongs into the session, which its owner
    /// can delete, and nowhere else.
    public static let typed = "words"

    /// The line for whoever reads the session
    public var full: String {
        if case .text(let words)? = data?[Self.typed] { "\(text). \(words)" } else { text }
    }

    /// The line for the console of the system, without what the player has typed
    public var console: String {
        let rest = data?.filter { $0.key != Self.typed } ?? [:]
        return rest.isEmpty ? text : "\(text) \(Value.group(rest))"
    }
}

/// Anything JSON can hold except null
public enum Value: Codable, Equatable, Sendable {
    case number(Double), text(String), flag(Bool), list([Value]), group([String: Value])

    /// Digits nobody needs only make the lines long
    public static func number(_ x: Double, digits: Int) -> Value {
        let k = pow(10, Double(digits)), y = (x * k).rounded() / k
        return .number(y.isFinite ? y : x)
    }

    public init(from decoder: Decoder) throws {
        let c = try decoder.singleValueContainer()
        if let v = try? c.decode(Bool.self) { self = .flag(v) }
        else if let v = try? c.decode(Double.self) { self = .number(v) }
        else if let v = try? c.decode(String.self) { self = .text(v) }
        else if let v = try? c.decode([Value].self) { self = .list(v) }
        else { self = .group(try c.decode([String: Value].self)) }
    }

    public func encode(to encoder: Encoder) throws {
        var c = encoder.singleValueContainer()
        switch self {
        case .number(let v) where !v.isFinite: try c.encode("\(v)") // JSON has no word for it
        case .number(let v): try c.encode(v)
        case .text(let v): try c.encode(v)
        case .flag(let v): try c.encode(v)
        case .list(let v): try c.encode(v)
        case .group(let v): try c.encode(v)
        }
    }
}

extension Value: CustomStringConvertible {
    public var description: String {
        switch self {
        case .number(let v): v.isFinite && v == v.rounded() && abs(v) < 1e15 ? "\(Int(v))" : "\(v)"
        case .text(let v): v
        case .flag(let v): v ? "ja" : "nein"
        case .list(let v): "[\(v.map(\.description).joined(separator: ", "))]"
        case .group(let v): "{\(v.sorted { $0.key < $1.key }.map { "\($0.key) \($0.value)" }.joined(separator: ", "))}"
        }
    }
}

extension Value: ExpressibleByFloatLiteral, ExpressibleByIntegerLiteral, ExpressibleByStringLiteral, ExpressibleByStringInterpolation,
    ExpressibleByBooleanLiteral, ExpressibleByArrayLiteral, ExpressibleByDictionaryLiteral {
    public init(floatLiteral v: Double) { self = .number(v) }
    public init(integerLiteral v: Int) { self = .number(Double(v)) }
    public init(stringLiteral v: String) { self = .text(v) }
    public init(booleanLiteral v: Bool) { self = .flag(v) }
    public init(arrayLiteral v: Value...) { self = .list(v) }
    public init(dictionaryLiteral v: (String, Value)...) { self = .group(Dictionary(v) { $1 }) }
}

public extension Value {
    static func pieces(_ list: [Piece]) -> Value { .list(list.map(Value.piece)) }

    static func piece(_ p: Piece) -> Value {
        var d: [String: Value] = [
            "x": .number(p.x, digits: 2), "y": .number(p.y, digits: 2),
            "width": .number(p.width, digits: 2), "height": .number(p.height, digits: 2),
            "hue": hue(p.hue), "saturation": .number(p.saturation, digits: 3),
            "covered": .flag(p.covered), "box": .list(p.box.map { .number($0, digits: 0) })]
        if let c = p.color { d["color"] = .text(c.rawValue) }
        if let h = p.measuredHeight { d["lidar"] = .number(h, digits: 1) }
        return .group(d)
    }

    static func colors(_ list: [LearnedColor]) -> Value {
        .list(list.map { ["color": .text($0.color.rawValue), "hue": hue($0.hue), "saturation": .number($0.saturation, digits: 3)] })
    }

    /// Never 360: that is 0
    private static func hue(_ degrees: Double) -> Value {
        .number(((degrees * 10).rounded() / 10).truncatingRemainder(dividingBy: 360))
    }

    /// `drift()` of the eyes: cm, or in words why there is no number
    static func drift(_ cm: Double?) -> Value {
        guard let cm else { return "nicht prüfbar" }
        return cm.isFinite ? .number(cm, digits: 2) : "nicht gefunden"
    }
}
