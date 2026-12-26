import Foundation
import Observation
import RadarLog
import RadarTypes

/// How exactly a copy has to match
enum Accuracy: String, CaseIterable {
    case leicht, mittel, schwer

    /// cm
    var tolerance: Double {
        switch self {
        case .leicht: 4
        case .mittel: 2.5
        case .schwer: 1.5
        }
    }
}

/// How long the sheet has to rest before a copy is checked
enum Patience: String, CaseIterable {
    case kurz, normal, lang

    /// s. Never shorter than Settings.stillTime, below that nothing is measured.
    var time: Double {
        switch self {
        case .kurz: 1
        case .normal: 1.5
        case .lang: 2.5
        }
    }
}

/// What the player has chosen, kept in UserDefaults. AppModel listens and passes it on to the running game.
@MainActor @Observable
final class Preferences {
    enum Change { case settings, volume, speech, look, lidar, sweep, pictures }

    var settings: Settings {
        didSet {
            guard settings != oldValue else { return }
            Knob.save(settings, store)
            onChange?(.settings)
        }
    }
    /// 0.1 to 1: without any sound the game would not make sense
    var volume: Double { didSet { keep(volume, "volume", oldValue, .volume) } }
    var speaks: Bool { didSet { keep(speaks, "speaks", oldValue, .speech) } }
    var holdsLook: Bool { didSet { keep(holdsLook, "holdsLook", oldValue, .look) } }
    var usesLidar: Bool { didSet { keep(usesLidar, "usesLidar", oldValue, .lidar) } }
    var showsSweep: Bool { didSet { keep(showsSweep, "showsSweep", oldValue, .sweep) } }
    /// The recorder keeps this one
    var keepsPictures: Bool {
        didSet {
            guard keepsPictures != oldValue else { return }
            Recorder.shared.keepsPictures = keepsPictures
            onChange?(.pictures)
        }
    }
    /// The picture story has been seen or skipped
    var knowsHow: Bool { didSet { keep(knowsHow, "knowsHow", oldValue, nil) } }

    @ObservationIgnored var onChange: ((Change) -> Void)?
    @ObservationIgnored private let store: UserDefaults

    init(store: UserDefaults = .standard) {
        self.store = store
        func flag(_ name: String) -> Bool { store.object(forKey: Self.key(name)) as? Bool ?? true }
        settings = Knob.load(store)
        volume = min(1, max(0.1, store.object(forKey: Self.key("volume")) as? Double ?? 1))
        speaks = flag("speaks")
        holdsLook = flag("holdsLook")
        usesLidar = flag("usesLidar")
        showsSweep = flag("showsSweep")
        keepsPictures = Recorder.shared.keepsPictures
        knowsHow = store.bool(forKey: Self.key("knowsHow"))
    }

    static func key(_ name: String) -> String { "wuerfelradar.\(name)" }

    private func keep<T: Equatable>(_ value: T, _ name: String, _ old: T, _ change: Change?) {
        guard value != old else { return }
        store.set(value, forKey: Self.key(name))
        if let change { onChange?(change) }
    }

    /// Everything as after the installation. The picture story does not come back.
    func reset() {
        settings = Settings()
        (volume, speaks, holdsLook, usesLidar, showsSweep) = (1, true, true, true, true)
        keepsPictures = Recorder.keepsPicturesByDefault
        for name in ["volume", "speaks", "holdsLook", "usesLidar", "showsSweep"] { store.removeObject(forKey: Self.key(name)) }
    }

    /// nil: a value of its own, set in the fine tuning
    var accuracy: Accuracy? {
        get { Accuracy.allCases.first { $0.tolerance == settings.tolerance } }
        set { if let newValue { settings.tolerance = newValue.tolerance } }
    }

    var patience: Patience? {
        get { Patience.allCases.first { $0.time == settings.checkTime } }
        set { if let newValue { settings.checkTime = newValue.time } }
    }

    /// For the log: without these nobody can tell later what a session says about LiDAR and the held exposure
    var facts: [String] {
        func word(_ on: Bool) -> String { on ? "an" : "aus" }
        return ["Hand mit LiDAR erkennen: \(word(usesLidar))", "Belichtung festhalten: \(word(holdsLook))",
                "Ansagen: \(word(speaks)), Lautstärke \(Int((volume * 100).rounded())) %, Suchstrahl: \(word(showsSweep)), Bilder mitschreiben: \(word(keepsPictures))",
                "Werte: " + (Knob.all + [Knob.patience]).map { "\($0.id) \(german(settings[keyPath: $0.path], $0.digits))" }.joined(separator: ", ")]
    }

    var data: [String: Value] {
        ["usesLidar": .flag(usesLidar), "holdsLook": .flag(holdsLook), "speaks": .flag(speaks), "volume": .number(volume, digits: 2),
         "showsSweep": .flag(showsSweep), "keepsPictures": .flag(keepsPictures), "settings": .group(settings.values.mapValues { .number($0) })]
    }
}
