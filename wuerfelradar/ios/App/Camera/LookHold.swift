import AVFoundation

/// Holds exposure and white balance of the camera ARKit uses.
/// Focus stays free on purpose: the intrinsics of every picture already contain it, so it does not harm the
/// measurement, while a fixed one would blur the picture as soon as the phone is moved or used in the hand.
final class LookHold: @unchecked Sendable {
    private let device: AVCaptureDevice?
    // Locking a device may block
    private let queue = DispatchQueue(label: "wuerfelradar.look", qos: .userInitiated)
    private let lock = NSLock()
    private var trouble: String?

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
            } catch {
                lock.withLock { trouble = "\(hold ? "Festhalten" : "Freigeben") ging nicht (\((error as NSError).code))" }
            }
        }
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
