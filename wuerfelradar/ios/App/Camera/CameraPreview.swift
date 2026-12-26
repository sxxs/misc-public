import CoreVideo
import RadarTypes
import UIKit

/// Clockwise quarter turns that bring the sensor picture upright
func quarterTurns(for orientation: UIInterfaceOrientation) -> Int {
    // ARCamera.h: 0 degrees landscapeRight, 90 portrait, 180 landscapeLeft, 270 portraitUpsideDown.
    // landscapeRight of the INTERFACE is UIDeviceOrientation.landscapeLeft.
    switch orientation {
    case .landscapeRight: 0
    case .landscapeLeft: 2
    case .portraitUpsideDown: 3
    default: 1
    }
}

/// The whole sensor picture, never cropped, upright in any orientation of the interface
final class CameraPreview: UIView {
    override class var layerClass: AnyClass { CAMetalLayer.self }
    private var metal: CAMetalLayer { layer as! CAMetalLayer }
    private let screen = Screen()

    override init(frame: CGRect) {
        super.init(frame: frame)
        backgroundColor = .black
        isUserInteractionEnabled = false
        metal.pixelFormat = .bgra8Unorm
        metal.framebufferOnly = true
        metal.isOpaque = true
        // The picture keeps its shape in the moments before a new one fits the turned view
        metal.contentsGravity = .resizeAspect
        screen.start(metal) { [weak self] in self?.refresh() }
    }

    required init?(coder: NSCoder) { nil }

    var turns: Int { quarterTurns(for: window?.windowScene?.effectiveGeometry.interfaceOrientation ?? .portrait) }

    override func layoutSubviews() {
        super.layoutSubviews()
        refresh()
    }

    override func didMoveToWindow() {
        super.didMoveToWindow()
        refresh()
    }

    private func refresh() {
        let scale = window?.windowScene?.screen.scale ?? traitCollection.displayScale
        metal.contentsScale = scale
        let size = CGSize(width: (bounds.width * scale).rounded(), height: (bounds.height * scale).rounded())
        if size.width > 0, size.height > 0, metal.drawableSize != size { metal.drawableSize = size }
        screen.layout = window == nil ? nil : Layout(width: bounds.width, height: bounds.height, turns: turns)
    }

    /// From any queue. Drops the picture if the last one is still on its way.
    nonisolated func show(_ picture: CVPixelBuffer) { screen.show(picture) }

    private struct Layout: Equatable { var width, height: Double; var turns: Int }

    /// The part behind the main thread
    private final class Screen: @unchecked Sendable {
        private let queue = DispatchQueue(label: "wuerfelradar.preview", qos: .userInteractive)
        private let lock = NSLock()
        private var busy = false, shown = 0, current: Layout?
        // set once before the first picture
        private var layer: CAMetalLayer?
        private var refresh: (@MainActor () -> Void)?
        // used on the queue only
        private var renderer: PictureRenderer?

        var layout: Layout? {
            get { lock.withLock { current } }
            set { lock.withLock { current = newValue } }
        }

        func start(_ layer: CAMetalLayer, refresh: @escaping @MainActor () -> Void) {
            self.layer = layer; self.refresh = refresh
            queue.async {
                self.renderer = PictureRenderer()
                layer.device = self.renderer?.device
            }
        }

        func show(_ picture: CVPixelBuffer) {
            let (free, look) = lock.withLock { () -> (Bool, Bool) in
                shown += 1
                let free = !busy && current != nil
                if free { busy = true }
                return (free, shown % 8 == 0)
            }
            // Turning from one landscape to the other keeps the size of the view: no layout, nobody tells
            if look { DispatchQueue.main.async { MainActor.assumeIsolated { self.refresh?() } } }
            guard free else { return }
            let held = Held(picture: picture)
            queue.async { [self] in
                let done: @Sendable () -> Void = { [self] in lock.withLock { busy = false } }
                guard let layout, let renderer, let layer, renderer.draw(
                    held.picture, quarterTurns: layout.turns, viewWidth: layout.width, viewHeight: layout.height,
                    target: { layer.nextDrawable().map { ($0.texture, $0) } }, done: done) else { return done() }
            }
        }

        private struct Held: @unchecked Sendable { let picture: CVPixelBuffer }
    }
}
