#if targetEnvironment(macCatalyst)
import UIKit

/// On the Mac the window has the size of a phone
@MainActor
enum MacWindow {
    static func prepare() async {
        guard let scene = UIApplication.shared.connectedScenes.compactMap({ $0 as? UIWindowScene }).first else { return }
        let size = Launch.window ?? CGSize(width: 402, height: 874)
        scene.titlebar?.titleVisibility = .hidden
        scene.titlebar?.toolbar = nil
        scene.sizeRestrictions?.minimumSize = CGSize(width: 320, height: 320)
        if Launch.window != nil {
            scene.sizeRestrictions?.minimumSize = size
            scene.sizeRestrictions?.maximumSize = size
        }
        scene.requestGeometryUpdate(.Mac(systemFrame: CGRect(origin: CGPoint(x: 80, y: 60), size: size)))
        try? await Task.sleep(for: .milliseconds(700))
    }
}
#endif
