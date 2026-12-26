#if DEBUG
import RadarGame
import UIKit

/// -snapshots <folder>: a picture of the window at every step of the demo, then the app quits.
/// Exit code 0 only if the round was won.
@MainActor
enum Snapshots {
    @Observable final class Round { var count = 0 }
    static let round = Round()

    private static var window: UIWindow? {
        UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.flatMap(\.windows).first { !$0.isHidden }
    }

    static func take(_ name: String, _ folder: String) async {
        guard let window else { return print("no window for \(name)") }
        let format = UIGraphicsImageRendererFormat()
        format.scale = 2
        let painter = UIGraphicsImageRenderer(bounds: window.bounds, format: format)
        // While the Mac is locked or the window is covered there is no display refresh. Asking for updates makes the
        // window draw, but a Canvas goes on showing its first drawings. So it gets built anew for every picture.
        round.count += 1
        var picture = UIImage()
        for _ in 0..<2 {
            picture = painter.image { _ in window.drawHierarchy(in: window.bounds, afterScreenUpdates: true) }
            try? await Task.sleep(for: .milliseconds(20))
        }
        do {
            try FileManager.default.createDirectory(atPath: folder, withIntermediateDirectories: true)
            try picture.pngData()?.write(to: URL(fileURLWithPath: folder).appendingPathComponent("\(name).png"))
        } catch { print("\(name): \(error)") }
    }

    static func watch(_ model: AppModel, seconds: Double = 90) {
        Task {
            try? await Task.sleep(for: .seconds(seconds))
            finish(won: false, model)
        }
    }

    static func finish(won: Bool, _ model: AppModel) {
        print(model.report)
        print(won ? "won" : "NOT won in time, phase \(model.phase), \(model.hint)")
        fflush(stdout)
        exit(won ? 0 : 1)
    }
}
#endif
