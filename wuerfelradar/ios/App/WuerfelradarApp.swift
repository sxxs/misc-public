import SwiftUI

@main
struct WuerfelradarApp: App {
    @State private var model = AppModel()

    var body: some Scene {
        WindowGroup { RootView(model: model) }
    }
}

/// Launch arguments, for trying the app without a camera
enum Launch {
    private static let arguments = ProcessInfo.processInfo.arguments

    static let demo = arguments.contains("-demo") || snapshots != nil

    /// Begins with a sheet of paper instead of marks on the table
    static let paper = arguments.contains("-papier")

    /// Folder for pictures of every state. Debug builds only.
    static let snapshots: String? = {
        #if DEBUG
        return value(after: "-snapshots")
        #else
        return nil
        #endif
    }()

    /// With -snapshots: reduced motion, corners tapped by hand, number of rounds
    static let calm = arguments.contains("-calm")
    static let manual = arguments.contains("-manual")
    static let rounds = Int(value(after: "-rounds") ?? "") ?? 1

    /// Size of the window on the Mac, for example 402x874
    static let window: CGSize? = {
        let parts = (value(after: "-window") ?? "").split(separator: "x").compactMap { Double($0) }
        return parts.count == 2 ? CGSize(width: parts[0], height: parts[1]) : nil
    }()

    private static func value(after name: String) -> String? {
        guard let i = arguments.firstIndex(of: name), i + 1 < arguments.count else { return nil }
        return arguments[i + 1]
    }
}
