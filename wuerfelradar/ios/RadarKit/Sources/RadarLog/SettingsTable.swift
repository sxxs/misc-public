import Foundation
import RadarTypes

/// The settings by name, so that logs of an older or newer version can still be read
public extension Settings {
    var values: [String: Double] {
        guard let data = try? JSONEncoder().encode(self) else { return [:] }
        return (try? JSONDecoder().decode([String: Double].self, from: data)) ?? [:]
    }

    /// Names that are missing keep their standard value, unknown ones are ignored. nil if a value does not fit.
    init?(values: [String: Double]) {
        let all = Settings().values.merging(values) { $1 }
        guard let data = try? JSONEncoder().encode(all), let new = try? JSONDecoder().decode(Settings.self, from: data) else { return nil }
        self = new
    }

    func changes(to new: Settings) -> [(name: String, old: Double, new: Double)] {
        let a = values, b = new.values
        return a.keys.sorted().compactMap { name in
            guard let old = a[name], let new = b[name], old != new else { return nil }
            return (name, old, new)
        }
    }
}
