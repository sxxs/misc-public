import Foundation
import RadarTypes

/// A setting with a slider in the diagnosis. The values are kept in UserDefaults.
struct Knob: Identifiable {
    let id: String
    let name: String
    let path: WritableKeyPath<Settings, Double>
    let range: ClosedRange<Double>
    let step: Double

    var digits: Int { step >= 1 ? 0 : step >= 0.1 ? 1 : 2 }

    static let all: [Knob] = [
        Knob(id: "tolerance", name: "Toleranz (cm)", path: \.tolerance, range: 1...8, step: 0.5),
        Knob(id: "satMin", name: "Farbsättigung mindestens", path: \.satMin, range: 0.1...0.8, step: 0.01),
        Knob(id: "hueTolerance", name: "Farbton-Abweichung (°)", path: \.hueTolerance, range: 8...45, step: 1),
        Knob(id: "minArea", name: "Kleinstes Teil (cm²)", path: \.minArea, range: 0.1...2, step: 0.05),
        Knob(id: "maxWidth", name: "Breitestes Teil (cm)", path: \.maxWidth, range: 2...8, step: 0.25),
        Knob(id: "maxHeight", name: "Höchstes Teil (cm)", path: \.maxHeight, range: 2...12, step: 0.5),
        Knob(id: "handHeight", name: "LiDAR: Hand ab Höhe (cm)", path: \.handHeight, range: 2...8, step: 0.1),
        Knob(id: "handArea", name: "LiDAR: Hand ab Fläche (cm²)", path: \.handArea, range: 1...30, step: 0.5),
        Knob(id: "skinSat", name: "Ohne LiDAR: Hand ab Sättigung", path: \.skinSat, range: 0.08...0.6, step: 0.01),
        Knob(id: "motionShare", name: "Bewegung ab (% des Blatts)", path: \.motionShare, range: 0.02...2, step: 0.01),
        Knob(id: "margin", name: "Blattrand ignorieren (cm)", path: \.margin, range: 0...2, step: 0.1),
    ]

    private static func key(_ id: String) -> String { "wuerfelradar.\(id)" }

    static func load() -> Settings {
        var settings = Settings()
        for knob in all {
            guard let value = UserDefaults.standard.object(forKey: key(knob.id)) as? Double else { continue }
            settings[keyPath: knob.path] = min(knob.range.upperBound, max(knob.range.lowerBound, value))
        }
        return settings
    }

    /// Only values that differ are kept, so that better defaults of a later version reach everybody
    static func save(_ settings: Settings) {
        let standard = Settings()
        for knob in all {
            let value = settings[keyPath: knob.path]
            if value == standard[keyPath: knob.path] { UserDefaults.standard.removeObject(forKey: key(knob.id)) }
            else { UserDefaults.standard.set(value, forKey: key(knob.id)) }
        }
    }
}

/// German number with a comma
func german(_ x: Double, _ digits: Int = 1) -> String {
    String(format: "%.\(digits)f", x).replacingOccurrences(of: ".", with: ",")
}
