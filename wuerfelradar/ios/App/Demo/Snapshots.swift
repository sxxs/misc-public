#if DEBUG
import RadarGame
import RadarLog
import UIKit

/// -snapshots <folder>: a picture of the window at every step of the demo, then the app quits.
/// Exit code 0 only if the round was won.
@MainActor
enum Snapshots {
    @Observable final class Round {
        var count = 0
        /// Which picture of the story is to be seen
        var story = 0
        /// Presses the last button of the report
        var reported = false
    }
    static let round = Round()

    /// Settings as after the installation, and none of the tour gets into the real ones
    static func store() -> UserDefaults {
        let name = "wuerfelradar.snapshots", store = UserDefaults(suiteName: name) ?? .standard
        store.removePersistentDomain(forName: name)
        return store
    }

    /// The longest scrolling text of the present page to its end
    static func scrollDown() {
        func all(_ view: UIView) -> [UIScrollView] { ((view as? UIScrollView).map { [$0] } ?? []) + view.subviews.flatMap(all) }
        guard let window, let view = all(window).filter({ !$0.isHidden }).max(by: { rest($0) < rest($1) }), rest(view) > 0 else { return }
        view.setContentOffset(CGPoint(x: 0, y: rest(view)), animated: false)
        func rest(_ v: UIScrollView) -> CGFloat { v.contentSize.height + v.adjustedContentInset.bottom - v.bounds.height }
    }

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
            await finish(won: false, model)
        }
    }

    static func finish(won: Bool, _ model: AppModel) async {
        if let session = await Recorder.shared.sessions().first(where: \.running) {
            for e in await Recorder.shared.entries(of: session) where e.kind != .performance { print(String(format: "%7.2f", e.t), e.kind.rawValue, e.text) }
        }
        Recorder.shared.end()
        _ = await Recorder.shared.sessions() // answers when the end has been written
        print(won ? "won" : "NOT won in time, phase \(model.phase), \(model.phase == .corners ? model.corners.title + " " + model.corners.hint : model.hint)")
        fflush(stdout)
        exit(won ? 0 : 1)
    }
}
#endif
