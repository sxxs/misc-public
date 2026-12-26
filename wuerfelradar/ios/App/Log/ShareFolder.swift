import Foundation

/// Files made for the share sheet. They are copies of logs and pictures and must not outlive the originals: whoever
/// deletes the logs wants the pictures gone.
enum ShareFolder {
    static let url = FileManager.default.temporaryDirectory.appendingPathComponent("Teilen", isDirectory: true)
    private static let lock = NSLock()
    nonisolated(unsafe) private static var ticket = 0

    /// Throws away what was shared before
    static func anew() throws {
        clear()
        try FileManager.default.createDirectory(at: url, withIntermediateDirectories: true)
    }

    static func clear() {
        lock.withLock { ticket += 1 }
        try? FileManager.default.removeItem(at: url)
    }

    /// The share sheet has gone. Whether the other side has finished reading by then nobody says, so the file stays a little.
    static func clearSoon() {
        let mine = lock.withLock { ticket }
        DispatchQueue.global(qos: .utility).asyncAfter(deadline: .now() + 60) {
            if lock.withLock({ ticket == mine }) { clear() }
        }
    }
}
