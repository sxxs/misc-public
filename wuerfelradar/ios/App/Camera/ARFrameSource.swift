import ARKit
import QuartzCore
import RadarLog
import RadarTypes
import UIKit

/// World tracking with the main camera. ARKit offers no other one for it: the ultra-wide only helps inside.
@MainActor
final class ARFrameSource: NSObject, FrameSource {
    var onFrame: (@Sendable (CameraFrame) -> Void)? { didSet { pump.setReceiver(onFrame) } }
    var onTrouble: ((String?) -> Void)?
    var onWorldLost: (() -> Void)?

    static var isSupported: Bool { ARWorldTrackingConfiguration.isSupported }

    private lazy var pump = FramePump { [weak self] event in
        Task { @MainActor [weak self] in self?.handle(event) }
    }
    private lazy var session: ARSession = {
        let session = ARSession()
        session.delegateQueue = pump.queue
        session.delegate = pump
        return session
    }()
    private lazy var preview: CameraPreview = {
        let view = CameraPreview(frame: .zero)
        pump.setPreview(view)
        return view
    }()
    private lazy var look = LookHold(device: Self.isSupported ? ARWorldTrackingConfiguration.configurableCaptureDeviceForPrimaryCamera : nil)

    private var wanted = false, running = false, holding = false
    private var failures = 0, plan = Plan.best
    private var trouble: String?
    /// Search for the sheet, for the log
    private var hunt: (since: Double, last: Double, found: Bool, kept: Bool)?

    /// What to give up when ARKit refuses a configuration
    private enum Plan: Int { case best, defaultFormat, noDepth }

    // MARK: start and stop

    func start() {
        guard Self.isSupported else {
            return report("Dieses Gerät kann seine Lage nicht verfolgen. Du brauchst ein iPhone mit ARKit.")
        }
        wanted = true
        failures = 0
        let permission = AVCaptureDevice.authorizationStatus(for: .video)
        Recorder.shared.note(.camera, "Kamera starten", ["permission": .text(Self.name(permission))])
        switch permission {
        case .authorized: run()
        case .notDetermined:
            AVCaptureDevice.requestAccess(for: .video) { [weak self] granted in
                Recorder.shared.note(.camera, granted ? "Kamera erlaubt" : "Kamera abgelehnt")
                Task { @MainActor [weak self] in
                    guard let self, self.wanted else { return }
                    if granted { self.run() } else { self.report(Self.denied) }
                }
            }
        case .restricted: report("Die Kamera ist auf diesem iPhone gesperrt, zum Beispiel durch die Bildschirmzeit. Gib sie dort frei.")
        default: report(Self.denied)
        }
    }

    func pause() {
        wanted = false
        guard running else { return }
        running = false
        look.apply(false)
        session.pause()
        Recorder.shared.note(.camera, "Kamera angehalten")
    }

    func idle(_ on: Bool) { pump.setIdle(on) }

    private static func name(_ s: AVAuthorizationStatus) -> String {
        switch s {
        case .authorized: "authorized"
        case .denied: "denied"
        case .notDetermined: "notDetermined"
        case .restricted: "restricted"
        @unknown default: "unknown"
        }
    }

    private static let denied = "Die Kamera ist nicht erlaubt. Such in den Einstellungen den Eintrag Würfelradar und schalte dort die Kamera ein."

    private func run(newWorld: Bool = false) {
        guard wanted else { return }
        running = true
        pump.reset()
        pump.setLook(look)
        report(nil)
        let configuration = configuration()
        session.run(configuration, options: newWorld ? [.resetTracking, .removeExistingAnchors] : [])
        Recorder.shared.note(.camera, "ARKit läuft: \(Self.describe(configuration.videoFormat))", [
            "plan": .text("\(plan)"), "newWorld": .flag(newWorld), "depth": .flag(configuration.frameSemantics.contains(.sceneDepth))])
        if newWorld { onWorldLost?() }
    }

    private func configuration() -> ARWorldTrackingConfiguration {
        let c = ARWorldTrackingConfiguration()
        c.worldAlignment = .gravity
        c.isAutoFocusEnabled = true
        c.planeDetection = []
        c.environmentTexturing = .none
        c.isLightEstimationEnabled = false
        if plan == .best, let format = Self.format { c.videoFormat = format }
        if plan != .noDepth, Self.hasDepth { c.frameSemantics = .sceneDepth }
        return c
    }

    private static var hasDepth: Bool { ARWorldTrackingConfiguration.supportsFrameSemantics(.sceneDepth) }

    /// 4:3 shows more of the table than 16:9. 1920 px are plenty for a working image of 960, larger ones only warm the
    /// phone. With 30 pictures a second the camera may expose longer, which helps in the evening.
    private static let format: ARConfiguration.VideoFormat? = {
        let good = ARWorldTrackingConfiguration.supportedVideoFormats.filter {
            $0.captureDevicePosition == .back && $0.captureDeviceType == .builtInWideAngleCamera
                && abs($0.imageResolution.width / $0.imageResolution.height - 4 / 3) < 0.01 && $0.imageResolution.width >= 960
        }
        return good.min {
            func rank(_ f: ARConfiguration.VideoFormat) -> (Double, Int) { (abs(f.imageResolution.width - 1920), abs(f.framesPerSecond - 30)) }
            return rank($0) < rank($1)
        }
    }()

    // MARK: what ARKit reports

    private func report(_ text: String?) {
        guard text != trouble else { return }
        trouble = text
        Recorder.shared.note(.camera, text.map { "Hinweis: \($0)" } ?? "Hinweis erledigt")
        onTrouble?(text)
    }

    private func handle(_ event: FramePump.Event) {
        guard running else { return }
        switch event {
        case .steady:
            failures = 0
            report(nil)
            // After a break the camera first has to find the right exposure again
            if holding { Task { [weak self] in
                try? await Task.sleep(for: .seconds(1))
                guard let self, self.running, self.holding else { return }
                self.look.apply(true)
            } }
        case .interrupted:
            Recorder.shared.note(.camera, "ARKit unterbrochen")
            look.apply(false)
            report("Die Kamera ist unterbrochen. Kehr zu Würfelradar zurück und schließe andere Apps mit Kamera.")
        case .resumed:
            Recorder.shared.note(.camera, "Unterbrechung vorbei")
            report(nil)
        case .placeLost:
            Recorder.shared.note(.problem, "Stelle nicht wiedergefunden, ARKit beginnt neu")
            run(newWorld: true)
        case .failed(let code, let domain):
            Recorder.shared.note(.error, "ARKit ist ausgefallen (\(code))", ["code": .number(Double(code)), "domain": .text(domain), "failures": .number(Double(failures)), "plan": .text("\(plan)")])
            failed(domain == ARErrorDomain ? ARError.Code(rawValue: code) : nil, code)
        }
    }

    /// ARKit has paused the session itself
    private func failed(_ reason: ARError.Code?, _ code: Int) {
        running = false
        look.apply(false)
        switch reason {
        case .cameraUnauthorized: report(Self.denied)
        case .unsupportedConfiguration, .invalidConfiguration:
            guard let next = Plan(rawValue: plan.rawValue + 1) else {
                return report("Dieses iPhone kann seine Lage nicht verfolgen (Fehler \(code)).")
            }
            plan = next
            run()
        default:
            failures += 1
            guard failures <= 3 else {
                return report("Die Kamera startet nicht (Fehler \(code)). Schließe andere Apps mit Kamera, beende Würfelradar und öffne es neu.")
            }
            report("Die Kamera startet neu. Einen Moment.")
            Task { [weak self] in
                try? await Task.sleep(for: .seconds(1))
                guard let self, !self.running else { return }
                self.run(newWorld: true)
            }
        }
    }

    // MARK: what the app asks for

    func makePreview() -> UIView { preview }

    var quarterTurns: Int { preview.turns }

    func suggestCorners() async -> [Vec2]? {
        guard running else { return nil }
        guard let (image, camera) = await pump.picture(longSide: 960, within: 2) else { return nil }
        let corners = await Task.detached(priority: .userInitiated) { CornerFinder.find(in: image, camera: camera) }.value
        searched(corners, image, camera)
        return corners
    }

    /// A search that leads nowhere is the first thing that can go wrong on a real table, so its picture is kept, once per search
    private func searched(_ corners: [Vec2]?, _ image: PixelImage, _ camera: CameraPose) {
        let now = CACurrentMediaTime(), found = corners != nil
        var hunt = self.hunt.flatMap { now - $0.last < 5 ? $0 : nil } ?? (since: now, last: now, found: !found, kept: false)
        if hunt.found != found {
            Recorder.shared.note(.sheet, found ? "Vier Ecken gefunden" : "Kein leeres Blatt gefunden",
                                 corners.map { ["corners": .list($0.map { [.number($0.x, digits: 1), .number($0.y, digits: 1)] })] } ?? [:])
            hunt.since = now
        }
        hunt.found = found
        hunt.last = now
        if !found, !hunt.kept, now - hunt.since > 6 {
            hunt.kept = true
            Recorder.shared.moment("Blatt nicht gefunden", frame: CameraFrame(time: now, image: image, depth: nil, camera: camera, tracking: .normal, trackingReason: "nicht vermerkt"),
                                   sheet: nil, settings: Settings(), learned: nil, pattern: nil, sight: nil)
        }
        self.hunt = hunt
    }

    func holdLook(_ hold: Bool) {
        holding = hold
        if running { look.apply(hold) }
    }

    /// The picture as the sensor delivers it, not turned: it can be fed to the recognition again
    func photo() async -> Data? {
        guard running, let (image, _) = await pump.picture(longSide: .max, within: 2) else { return nil }
        return await Task.detached(priority: .userInitiated) { PictureFile.jpeg(image) }.value
    }

    var facts: [String] {
        guard Self.isSupported else { return ["ARKit: auf diesem Gerät nicht möglich"] }
        let active = session.configuration?.videoFormat ?? Self.format
        let formats = ARWorldTrackingConfiguration.supportedVideoFormats.map {
            "\($0 == active ? "Format, benutzt" : "Format"): \(Self.describe($0))"
        }
        let depth = !Self.hasDepth ? "nicht vorhanden" : plan == .noDepth ? "von ARKit abgelehnt" : "an"
        return pump.facts + ["LiDAR: \(depth)"] + look.facts + formats
    }

    private static func describe(_ f: ARConfiguration.VideoFormat) -> String {
        let lens = switch f.captureDeviceType {
        case .builtInWideAngleCamera: "Hauptkamera"
        case .builtInUltraWideCamera: "Ultraweitwinkel"
        case .builtInTelephotoCamera: "Tele"
        default: f.captureDeviceType.rawValue
        }
        return "\(Int(f.imageResolution.width)) × \(Int(f.imageResolution.height)), \(f.framesPerSecond) Bilder/s, \(lens)"
    }
}
