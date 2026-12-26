import ARKit
import RadarLog
import RadarTypes

/// Receives the pictures of ARKit on a queue of its own, copies what is needed and lets go of them at once
final class FramePump: NSObject, ARSessionDelegate, @unchecked Sendable {
    enum Event: Sendable {
        case steady                 // tracking became normal
        case interrupted, resumed
        case placeLost              // still not relocalised after a while
        case failed(code: Int, domain: String)
    }

    /// Seconds between two working pictures. The rest measurement looks at five in a row: closer together they would
    /// all show the same moment, and the phone would get warm for nothing.
    private static let pace = 0.05
    private static let patience = 12.0

    let queue = DispatchQueue(label: "wuerfelradar.arkit", qos: .userInteractive)
    private let work = DispatchQueue(label: "wuerfelradar.work", qos: .userInitiated)
    private let lock = NSLock()

    // guarded by the lock
    private var receiver: (@Sendable (CameraFrame) -> Void)?
    private var preview: CameraPreview?
    private var working = false, idle = false
    private var waiting: [Int: (longSide: Int, answer: @Sendable ((PixelImage, CameraPose)?) -> Void)] = [:]
    private var tickets = 0
    private var notes: [String] = []
    private var copyTime = 0.0
    private var look: LookHold?

    // used on the queue only
    private let copy = PixelCopy()
    private var last = 0.0, searchingSince: Double?, reported = false, steady = false, described = false
    /// Tracking in the words of ARKit, and the pictures left out since the last one that was sent
    private var reason = "", dropped = 0

    private let onEvent: @Sendable (Event) -> Void
    init(onEvent: @escaping @Sendable (Event) -> Void) { self.onEvent = onEvent }

    func setReceiver(_ r: (@Sendable (CameraFrame) -> Void)?) { lock.withLock { receiver = r } }
    func setPreview(_ p: CameraPreview) { lock.withLock { preview = p } }
    func setLook(_ l: LookHold) { lock.withLock { look = l } }
    /// Only the tracking is watched then, and single pictures are still answered
    func setIdle(_ on: Bool) { lock.withLock { idle = on } }

    /// Lines about the pictures as they really arrive
    var facts: [String] {
        lock.withLock { notes + (copyTime > 0 ? [String(format: "Bild kopieren: %.1f ms", locale: Locale(identifier: "de_DE"), copyTime * 1000)] : []) }
    }

    /// A new coordinate system or a new format
    func reset() {
        queue.async { [self] in searchingSince = nil; reported = false; steady = false; described = false }
    }

    /// The next picture in the wanted size, nil if none comes in time
    func picture(longSide: Int, within seconds: Double) async -> (PixelImage, CameraPose)? {
        await withCheckedContinuation { continuation in
            let answer: @Sendable ((PixelImage, CameraPose)?) -> Void = { continuation.resume(returning: $0) }
            let ticket = lock.withLock { () -> Int in
                tickets += 1
                waiting[tickets] = (longSide, answer)
                return tickets
            }
            queue.asyncAfter(deadline: .now() + seconds) { [self] in
                lock.withLock { waiting.removeValue(forKey: ticket) }?.answer(nil)
            }
        }
    }

    // MARK: ARSessionDelegate

    func session(_ session: ARSession, didUpdate frame: ARFrame) {
        autoreleasepool { take(frame) }
    }

    func sessionWasInterrupted(_ session: ARSession) {
        steady = false
        onEvent(.interrupted)
    }

    func sessionInterruptionEnded(_ session: ARSession) { onEvent(.resumed) }

    /// Yes: the sheet lies in world coordinates and is worth nothing in a new coordinate system
    func sessionShouldAttemptRelocalization(_ session: ARSession) -> Bool { true }

    func session(_ session: ARSession, didFailWithError error: Error) {
        steady = false
        let e = error as NSError
        onEvent(.failed(code: e.code, domain: e.domain))
    }

    // MARK: one picture

    private func take(_ frame: ARFrame) {
        let picture = frame.capturedImage
        let tracking = judge(frame.camera.trackingState, frame.timestamp)
        let (show, wanted, free, busy, look) = lock.withLock { () -> (CameraPreview?, [(longSide: Int, answer: @Sendable ((PixelImage, CameraPose)?) -> Void)], Bool, Bool, LookHold?) in
            defer { waiting = [:] }
            return (idle ? nil : preview, Array(waiting.values), !working && !idle && receiver != nil, working && !idle, look)
        }
        show?.show(picture)
        if !described { describe(frame) }

        // Rare and much larger: its buffers are not worth keeping
        for w in wanted { w.answer((try? PixelCopy().image(from: picture, longSide: w.longSide)).map { ($0, pose(frame.camera, $0)) }) }

        guard frame.timestamp - last >= Self.pace - 0.005 else { return }
        if busy { dropped += 1 }
        guard free else { return }
        last = frame.timestamp
        let start = ProcessInfo.processInfo.systemUptime
        let image: PixelImage
        do { image = try copy.image(from: picture, longSide: 960) } catch { return note("Bild nicht lesbar: \(error)") }
        let depth = frame.sceneDepth.flatMap { DepthCopy.map(depth: $0.depthMap, confidence: $0.confidenceMap) }
        let copied = CameraFrame(time: frame.timestamp, image: image, depth: depth, camera: pose(frame.camera, image), tracking: tracking,
                                 trackingReason: reason, look: look?.look(exposure: frame.camera.exposureDuration), dropped: dropped)
        dropped = 0
        let took = ProcessInfo.processInfo.systemUptime - start
        let receive = lock.withLock { () -> (@Sendable (CameraFrame) -> Void)? in
            copyTime = copyTime == 0 ? took : copyTime * 0.95 + took * 0.05
            working = receiver != nil
            return receiver
        }
        guard let receive else { return }
        work.async { [self] in
            receive(copied)
            lock.withLock { working = false }
        }
    }

    private func pose(_ camera: ARCamera, _ image: PixelImage) -> CameraPose {
        PoseCopy.pose(intrinsics: camera.intrinsics, of: (Double(camera.imageResolution.width), Double(camera.imageResolution.height)),
                      to: (image.width, image.height), transform: camera.transform)
    }

    private func judge(_ state: ARCamera.TrackingState, _ now: Double) -> Tracking {
        var searching = false, result = Tracking.normal, raw = "normal"
        switch state {
        case .normal: break
        case .notAvailable:
            raw = "notAvailable"
            result = .unavailable("Die Kamera sucht noch ihre Lage. Einen Moment.")
        case .limited(let why):
            switch why {
            case .initializing:
                raw = "limited.initializing"
                result = .limited("Beweg das iPhone langsam ein Stück zur Seite und zurück.")
            case .excessiveMotion:
                raw = "limited.excessiveMotion"
                result = .limited("Zu schnell. Halt das iPhone ruhiger.")
            case .insufficientFeatures:
                raw = "limited.insufficientFeatures"
                result = .limited("Ich erkenne zu wenig. Mach mehr Licht oder leg etwas Gemustertes neben das Blatt.")
            case .relocalizing:
                searching = true
                raw = "limited.relocalizing"
                result = .limited("Halt das iPhone wieder so wie vorher. Ich suche die Stelle.")
            @unknown default:
                raw = "limited.unknown"
                result = .limited("Die Lage der Kamera ist unsicher. Einen Moment.")
            }
        }
        if raw != reason {
            Recorder.shared.note(.tracking, "Lage: \(raw)", ["reason": .text(raw), "before": .text(reason), "lost": .flag(reason == "normal")])
            reason = raw
        }
        if !searching { searchingSince = nil; reported = false }
        else if let since = searchingSince {
            if now - since > Self.patience, !reported { reported = true; onEvent(.placeLost) }
        } else { searchingSince = now }
        if result == .normal, !steady { onEvent(.steady) }
        steady = result == .normal
        return result
    }

    private func note(_ text: String) {
        lock.withLock { if !notes.contains(text) { notes.append(text) } }
        Recorder.shared.note(.error, text)
    }

    private func describe(_ frame: ARFrame) {
        described = true
        let picture = frame.capturedImage
        let matrix = CVBufferCopyAttachment(picture, kCVImageBufferYCbCrMatrixKey, nil) as? String ?? "ohne Angabe"
        let primaries = CVBufferCopyAttachment(picture, kCVImageBufferColorPrimariesKey, nil) as? String ?? "ohne Angabe"
        let lines = ["Bild: \(CVPixelBufferGetWidth(picture)) × \(CVPixelBufferGetHeight(picture)), \(fourLetters(CVPixelBufferGetPixelFormatType(picture))), Matrix \(matrix), Farbraum \(primaries)",
                     String(format: "Brennweite: %.0f px", frame.camera.intrinsics.columns.0.x)]
        lock.withLock { notes = lines }
        Recorder.shared.note(.camera, "Erstes Bild. \(lines.joined(separator: ". "))", [
            "width": .number(Double(CVPixelBufferGetWidth(picture))), "height": .number(Double(CVPixelBufferGetHeight(picture))),
            "depth": .flag(frame.sceneDepth != nil)])
    }

    private func fourLetters(_ code: OSType) -> String {
        String(bytes: [24, 16, 8, 0].map { UInt8(code >> $0 & 255) }, encoding: .ascii) ?? "\(code)"
    }
}
