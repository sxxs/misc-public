import Foundation
import RadarTypes

/// A setting with a slider in the fine tuning. The values are kept in UserDefaults.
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
        Knob(id: "motionShare", name: "Bewegung ab (% des Felds)", path: \.motionShare, range: 0.02...2, step: 0.01),
        Knob(id: "margin", name: "Rand ignorieren (cm)", path: \.margin, range: 0...2, step: 0.1),
        Knob(id: "groundDistance", name: "Tisch: Abstand von seiner Farbe", path: \.groundDistance, range: 2...15, step: 0.5),
        Knob(id: "markRadius", name: "Tisch: frei um jede Ecke (cm)", path: \.markRadius, range: 0.5...5, step: 0.1),
    ]

    /// The values with a slider as after the installation; everything else stays as it was chosen
    static func usual(_ settings: Settings) -> Settings {
        let standard = Settings()
        return all.reduce(into: settings) { $0[keyPath: $1.path] = standard[keyPath: $1.path] }
    }

    /// Have no slider, only a choice in the settings
    static let patience = Knob(id: "checkTime", name: "Wartezeit vor der Prüfung (s)", path: \.checkTime, range: 0.7...4, step: 0.1)
    static let help = Knob(id: "helpLevel", name: "Hilfe", path: \.helpLevel, range: 0...2, step: 1)
    static let chosen = [patience, help]

    @MainActor static func load(_ store: UserDefaults) -> Settings {
        var settings = Settings()
        for knob in all + chosen {
            guard let value = store.object(forKey: Preferences.key(knob.id)) as? Double else { continue }
            settings[keyPath: knob.path] = min(knob.range.upperBound, max(knob.range.lowerBound, value))
        }
        return settings
    }

    /// Only values that differ are kept, so that better defaults of a later version reach everybody
    @MainActor static func save(_ settings: Settings, _ store: UserDefaults) {
        let standard = Settings()
        for knob in all + chosen {
            let value = settings[keyPath: knob.path], key = Preferences.key(knob.id)
            if value == standard[keyPath: knob.path] { store.removeObject(forKey: key) } else { store.set(value, forKey: key) }
        }
    }
}

/// German number with a comma
func german(_ x: Double, _ digits: Int = 1) -> String {
    String(format: "%.\(digits)f", x).replacingOccurrences(of: ".", with: ",")
}
