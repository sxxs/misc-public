import RadarTypes

/// What the game says and plays for a colour
public struct ColorInfo: Equatable, Sendable {
    public let name: String
    /// degrees, only a starting point for learning
    public let hue: Double
    /// Hz
    public let frequency: Double
    let one, many: String

    public static func of(_ color: PieceColor) -> ColorInfo {
        switch color {
        case .rot: ColorInfo(name: "rot", hue: 0, frequency: 523.25, one: "ein rotes", many: "rote")
        case .gelb: ColorInfo(name: "gelb", hue: 50, frequency: 392.0, one: "ein gelbes", many: "gelbe")
        case .gruen: ColorInfo(name: "grün", hue: 135, frequency: 329.63, one: "ein grünes", many: "grüne")
        case .blau: ColorInfo(name: "blau", hue: 218, frequency: 261.63, one: "ein blaues", many: "blaue")
        }
    }

    /// "ein rotes", "zwei rote"
    public func wording(_ count: Int) -> String { count == 1 ? one : "\(numberWord(count)) \(many)" }
}

private let words = ["null", "ein", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun"]
func numberWord(_ n: Int) -> String { words.indices.contains(n) ? words[n] : String(n) }

func hueDifference(_ a: Double, _ b: Double) -> Double {
    let d = abs(a - b).truncatingRemainder(dividingBy: 360)
    return d > 180 ? 360 - d : d
}

public enum LearnProblem: Error, Equatable, Sendable {
    case count(Int), wrongColors, tooSimilar

    public var text: String {
        switch self {
        case .count(let n): "Ich sehe \(n == 1 ? "eins" : numberWord(n)) von vier Teilen."
        case .wrongColors: "Ich brauche je ein rotes, gelbes, grünes und blaues Teil."
        case .tooSimilar: "Zwei Farben sind sich zu ähnlich."
        }
    }
}

/// Four pieces of unknown colour, in the order given
public func learnColors(_ pieces: [Piece]) -> Result<[LearnedColor], LearnProblem> {
    let all = PieceColor.allCases
    guard pieces.count == all.count else { return .failure(.count(pieces.count)) }
    var best: (sum: Double, pick: [PieceColor]) = (.infinity, [])
    func walk(_ sum: Double, _ pick: [PieceColor]) {
        if pick.count == pieces.count {
            if sum < best.sum { best = (sum, pick) }
            return
        }
        for c in all where !pick.contains(c) {
            walk(sum + hueDifference(pieces[pick.count].hue, ColorInfo.of(c).hue), pick + [c])
        }
    }
    walk(0, [])
    guard best.pick.count == pieces.count else { return .failure(.wrongColors) } // hue is not a number
    let learned = zip(pieces, best.pick).map { LearnedColor(color: $1, hue: $0.hue, saturation: $0.saturation) }
    if learned.contains(where: { hueDifference($0.hue, ColorInfo.of($0.color).hue) > 50 }) { return .failure(.wrongColors) }
    for (i, a) in learned.enumerated() {
        for b in learned[(i + 1)...] where hueDifference(a.hue, b.hue) < 20 { return .failure(.tooSimilar) }
    }
    return .success(learned)
}
