import AVFoundation
import QuartzCore
import RadarLog

/// Holds exposure and white balance of the camera ARKit uses.
/// Focus stays free on purpose: the intrinsics of every picture already contain it, so it does not harm the
/// measurement, while a fixed one would blur the picture as soon as the phone is moved or used in the hand.
final class LookHold: @unchecked Sendable {
    private let device: AVCaptureDevice?
    // Locking a device may block
    private let queue = DispatchQueue(label: "wuerfelradar.look", qos: .userInitiated)
    private let lock = NSLock()
    private var trouble: String?
    private var seen: CameraLook?, seenAt = -Double.infinity

    init(device: AVCaptureDevice?) { self.device = device }

    func apply(_ hold: Bool) {
        queue.async { [self] in
            guard let device else { return }
            do {
                try device.lockForConfiguration()
                defer { device.unlockForConfiguration() }
                // Unsupported values raise an exception that Swift cannot catch
                let exposure: AVCaptureDevice.ExposureMode = hold ? .locked : .continuousAutoExposure
                if device.isExposureModeSupported(exposure) { device.exposureMode = exposure }
                let balance: AVCaptureDevice.WhiteBalanceMode = hold ? .locked : .continuousAutoWhiteBalance
                if device.isWhiteBalanceModeSupported(balance) { device.whiteBalanceMode = balance }
                lock.withLock { trouble = nil }
                let look = read(device)
                Recorder.shared.note(.camera, hold ? "Belichtung und Weißabgleich festhalten" : "Belichtung und Weißabgleich freigeben", ["look": .look(look)])
            } catch {
                let text = "\(hold ? "Festhalten" : "Freigeben") ging nicht (\((error as NSError).code))"
                lock.withLock { trouble = text }
                Recorder.shared.note(.error, "Belichtung: \(text)")
            }
        }
    }

    /// Exposure, ISO and white balance, at most half a second old: the camera thread must not wait for the device.
    /// `exposure` is that of the picture itself.
    func look(exposure: Double) -> CameraLook? {
        let now = CACurrentMediaTime()
        let (known, old) = lock.withLock { () -> (CameraLook?, Bool) in
            let old = now - seenAt > 0.5
            if old { seenAt = now }
            return (seen, old)
        }
        if old, let device { queue.async { [self] in _ = read(device) } }
        guard var look = known else { return nil }
        look.exposure = exposure
        return look
    }

    private func read(_ device: AVCaptureDevice) -> CameraLook {
        let gains = device.deviceWhiteBalanceGains
        let look = CameraLook(exposure: device.exposureDuration.seconds, iso: Double(device.iso),
                              balance: [gains.redGain, gains.greenGain, gains.blueGain].map(Double.init),
                              exposureHeld: device.exposureMode == .locked, balanceHeld: device.whiteBalanceMode == .locked)
        lock.withLock { seen = look }
        return look
    }

    var facts: [String] {
        guard let device else { return ["Belichtung und Weißabgleich: auf diesem Gerät nicht einstellbar"] }
        func state(_ name: String, can: Bool, held: Bool) -> String {
            "\(name): \(can ? (held ? "festgehalten" : "automatisch") : "kann nicht festgehalten werden")"
        }
        return [state("Belichtung", can: device.isExposureModeSupported(.locked), held: device.exposureMode == .locked),
                state("Weißabgleich", can: device.isWhiteBalanceModeSupported(.locked), held: device.whiteBalanceMode == .locked)]
            + (lock.withLock { trouble }.map { [$0] } ?? [])
    }
}
