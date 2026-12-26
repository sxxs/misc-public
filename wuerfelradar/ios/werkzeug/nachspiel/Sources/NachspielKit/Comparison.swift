import Foundation
import RadarGame
import RadarTypes

/// What the app saw against what is computed here
public enum Comparison: Equatable {
    case identical
    /// The last digits differ, because sin() and the like are not the same on every system
    case rounding
    case different([String])

    public init(_ recorded: Sight, _ new: Sight) {
        if recorded == new { self = .identical; return }
        var list: [String] = []
        if recorded.raised != new.raised { list.append(new.raised ? "Hand laut LiDAR kommt dazu" : "Hand laut LiDAR fehlt jetzt") }
        list += Self.differences(recorded.pieces, new.pieces, "")
        list += Self.differences(recorded.odd, new.odd, "Fremdes: ")
        self = list.isEmpty ? .rounding : .different(list)
    }

    private static func differences(_ old: [Piece], _ new: [Piece], _ prefix: String) -> [String] {
        var out: [String] = []
        for color in PieceColor.allCases.map(Optional.init) + [nil] {
            let a = old.filter { $0.color == color }, b = new.filter { $0.color == color }
            let pairs = assign(a.map { Vec2($0.x, $0.y) }, b.map { Vec2($0.x, $0.y) }), name = prefix + word(color)
            for (i, p) in a.enumerated() where !pairs.contains(where: { $0.want == i }) { out.append("\(name) \(place(p)) fehlt jetzt") }
            for (i, p) in b.enumerated() where !pairs.contains(where: { $0.have == i }) { out.append("\(name) \(place(p)) kommt dazu") }
            for pair in pairs {
                let p = a[pair.want], q = b[pair.have]
                var parts: [String] = []
                func check(_ what: String, _ x: Double, _ y: Double, _ digits: Int) {
                    if abs(x - y) > 1e-6 { parts.append("\(what) \(number(x, digits)) → \(number(y, digits))") }
                }
                check("x", p.x, q.x, 2); check("y", p.y, q.y, 2); check("Breite", p.width, q.width, 2); check("Höhe", p.height, q.height, 2)
                let turn = abs(p.hue - q.hue).truncatingRemainder(dividingBy: 360)
                if min(turn, 360 - turn) > 1e-6 { parts.append("Farbton \(number(p.hue, 1)) → \(number(q.hue, 1))") }
                check("Sättigung", p.saturation, q.saturation, 3)
                if p.covered != q.covered { parts.append(q.covered ? "jetzt verdeckt" : "nicht mehr verdeckt") }
                if (p.measuredHeight == nil) != (q.measuredHeight == nil) { parts.append("LiDAR-Höhe nur einmal") }
                else if let h = p.measuredHeight, let k = q.measuredHeight { check("LiDAR", h, k, 1) }
                if zip(p.box, q.box).contains(where: { abs($0 - $1) > 1e-6 }) { parts.append("Kasten anders") }
                if !parts.isEmpty { out.append("\(name) \(place(p)): \(parts.joined(separator: ", "))") }
            }
        }
        return out
    }
}

func word(_ color: PieceColor?) -> String { color.map { ColorInfo.of($0).name } ?? "ohne Farbe" }
func place(_ p: Piece) -> String { "\(number(p.x, 1))|\(number(p.y, 1))" }
func number(_ x: Double, _ digits: Int = 1) -> String { String(format: "%.\(digits)f", x).replacingOccurrences(of: ".", with: ",") }
