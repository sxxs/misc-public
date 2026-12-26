import ARKit
import RadarLog
import RadarTypes
import RadarVision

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
    private var table: (plane: TablePlane?, measured: Bool) = (nil, false)

    // used on `work` only
    private var keeper = PlaneKeeper()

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

    /// The top of the table as measured so far
    var plane: TablePlane? { lock.withLock { table.plane } }

    /// Lines about the pictures as they really arrive
    var facts: [String] {
        lock.withLock { notes + ["Tischfläche: \(table.plane == nil ? "noch nicht gefunden" : table.measured ? "mit LiDAR gemessen" : "von ARKit")"] + (copyTime > 0 ? [String(format: "Bild kopieren: %.1f ms", locale: Locale(identifier: "de_DE"), copyTime * 1000)] : []) }
    }

    /// A new coordinate system or a new format
    func reset() {
        queue.async { [self] in searchingSince = nil; reported = false; steady = false; described = false }
        work.async { [self] in
            keeper = PlaneKeeper()
            lock.withLock { table = (nil, false) }
        }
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
        let patches = tracking == .normal ? frame.anchors.compactMap { ($0 as? ARPlaneAnchor).flatMap(PlanePatch.init) } : []
        let took = ProcessInfo.processInfo.systemUptime - start
        let receive = lock.withLock { () -> (@Sendable (CameraFrame) -> Void)? in
            copyTime = copyTime == 0 ? took : copyTime * 0.95 + took * 0.05
            working = receiver != nil
            return receiver
        }
        guard let receive else { return }
        work.async { [self] in
            var copied = copied
            // While ARKit is unsure of the place of the camera its measurements would spoil the plane
            if tracking == .normal {
                let known = keeper.plane != nil
                keeper.see(copied.depth, camera: copied.camera, patches: patches)
                lock.withLock { table = (keeper.plane, keeper.measured) }
                if !known, keeper.plane != nil { Recorder.shared.note(.camera, "Tischfläche \(keeper.measured ? "mit LiDAR gemessen" : "von ARKit")") }
            }
            copied.plane = keeper.plane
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
                result = .limited("Ich erkenne zu wenig. Mach mehr Licht oder leg etwas Gemustertes auf den Tisch.")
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

private extension PlanePatch {
    /// The anchor is exactly level. Since iOS 16 its extent has a rotation of its own around the vertical axis.
    init?(_ anchor: ARPlaneAnchor) {
        guard anchor.alignment == .horizontal else { return nil }
        let t = anchor.transform, extent = anchor.planeExtent, up = t.columns.1
        guard up.y > 0.9 else { return nil }
        let turned = simd_quatf(angle: extent.rotationOnYAxis, axis: SIMD3(0, 1, 0)).act(SIMD3(1, 0, 0))
        func vec(_ v: SIMD4<Float>) -> Vec3 { Vec3(Double(v.x), Double(v.y), Double(v.z)) }
        self.init(centre: vec(t * SIMD4(anchor.center, 1)), up: vec(up), along: vec(t * SIMD4(turned, 0)), width: Double(extent.width), depth: Double(extent.height))
    }
}
