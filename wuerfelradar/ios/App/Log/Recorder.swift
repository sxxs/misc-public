import Foundation
import os
import QuartzCore
import RadarLog
import RadarTypes
import RadarVision
import UIKit

typealias SessionInfo = RadarLog.SessionInfo

/// Writes down what happens, so that somebody who was not there can find out later what went wrong and compute the
/// recorded pictures again. Everything stays on the phone until its owner shares it. Can be called from everywhere and
/// never makes the caller wait: lines are written on one queue of low priority, pictures on another.
/// What the files mean stands in werkzeug/LIESMICH.md.
final class Recorder: @unchecked Sendable {
    static let shared = Recorder()

    private static let mostSessions = 20, mostBytes = 300_000_000, mostWaiting = 3
    /// The one moment somebody has asked for: it may wait although others already do
    static let reported = "Problem gemeldet"
    /// Pictures are only kept while the phone has this much left
    private static let spareBytes: Int64 = 1_000_000_000
    /// For the picture somebody has asked for the limits are wider
    private static let reserve = 40_000_000, leastSpare: Int64 = 200_000_000
    /// Far more than hours of playing need
    private static let longestCourse = 20_000_000

    private let queue = DispatchQueue(label: "wuerfelradar.log", qos: .utility)
    // May wait for `queue`, never the other way round
    private let pictures = DispatchQueue(label: "wuerfelradar.moments", qos: .utility)

    private let lock = NSLock()
    private var waiting = 0, watching = false

    private struct Open {
        var folder: SessionFolder
        var head: SessionHead
        var file: FileHandle
        /// Host time
        var begun: Double
        var moments = 0, written = 0
    }

    // only on `queue`
    private var open: Open?
    private var journal = Journal(), history = FrameHistory()
    private var buffer = Data(), flushPlanned = false
    /// Noted before the session began, with host times
    private var early: [Entry] = []

    // only on `pictures`
    private var bytes = 0, saidFull = false

    private let library: SessionLibrary = {
        var root = URL.applicationSupportDirectory
        #if targetEnvironment(macCatalyst)
        // On the Mac this folder belongs to all apps. "-protokolle <folder>" after the program puts the sessions elsewhere.
        root = UserDefaults.standard.string(forKey: "protokolle").map { URL(fileURLWithPath: $0) }
            ?? root.appendingPathComponent(Bundle.main.bundleIdentifier ?? "wuerfelradar", isDirectory: true)
        #endif
        root.appendPathComponent("Protokolle", isDirectory: true)
        try? FileManager.default.createDirectory(at: root, withIntermediateDirectories: true)
        var values = URLResourceValues()
        values.isExcludedFromBackup = true
        try? root.setResourceValues(values)
        return SessionLibrary(root)
    }()

    private init() {
        // Left behind by a run that was ended while something was being shared
        pictures.async { ShareFolder.clear() }
    }

    // MARK: Settings

    static let keepsPicturesKey = "wuerfelradar.keepsPictures"
    static var keepsPicturesByDefault: Bool {
        #if DEBUG
        true
        #else
        false
        #endif
    }

    /// UserDefaults are the only place of this value, so it does not matter who changes it
    var keepsPictures: Bool {
        get { UserDefaults.standard.object(forKey: Self.keepsPicturesKey) as? Bool ?? Self.keepsPicturesByDefault }
        set { UserDefaults.standard.set(newValue, forKey: Self.keepsPicturesKey) }
    }

    // MARK: Session

    /// Ends the session that is open, if any
    func begin(facts: [String], demo: Bool) {
        watch()
        let clock = CACurrentMediaTime(), date = Date()
        queue.async { [self] in start(facts: facts, demo: demo, clock: clock, date: date) }
    }

    func end() {
        note(.app, "Sitzung beendet")
        queue.async { [self] in finish() }
    }

    func note(_ kind: Entry.Kind, _ text: String, _ data: [String: Value] = [:]) {
        let clock = CACurrentMediaTime()
        queue.async { [self] in take(Entry(t: clock, kind: kind, text: text, data: data.isEmpty ? nil : data)) }
    }

    /// One picture in a few numbers, with host time. Only written when something goes wrong soon after.
    func frame(_ state: FrameState) {
        queue.async { [self] in
            guard let open else { return }
            var state = state
            state.t -= open.begun
            history.add(state)
        }
    }

    /// What became of a moment
    enum Kept: Sendable { case all, noPicture, nothing }

    /// Everything needed to compute this picture again. `learned` are the colours that were known when `sight` was seen,
    /// `ground` is what was known of the empty table.
    /// `picture` nil: as the owner has set it. `then` is always called, on any queue.
    func moment(_ reason: String, frame: CameraFrame, field: Field?, ground: TableLook?, settings: Settings, learned: [LearnedColor]?, pattern: [Piece]?, sight: Sight?,
                picture: Bool? = nil, then: (@Sendable (Kept) -> Void)? = nil) {
        let clock = CACurrentMediaTime()
        let most = reason == Self.reported ? Self.mostWaiting + 2 : Self.mostWaiting
        guard lock.withLock({ waiting < most ? { waiting += 1; return true }() : false }) else {
            note(.app, "Moment ausgelassen, es warten schon \(Self.mostWaiting): \(reason)")
            then?(.noPicture)
            return
        }
        queue.async { [self] in
            guard var now = open else {
                lock.withLock { waiting -= 1 }
                then?(.nothing)
                return
            }
            now.moments += 1
            open = now
            let new = Moment(number: now.moments, reason: reason, t: frame.time - now.begun, camera: frame.camera, sheet: field?.sheet, settings: settings,
                             learned: learned, pattern: pattern, sight: sight, tracking: frame.trackingReason, look: frame.look,
                             field: field, ground: ground, plane: frame.plane)
            take(Entry(t: clock, kind: .app, text: "Moment \(new.number): \(reason)", data: ["moment": .number(Double(new.number))]))
            pictures.async { [self] in
                let kept = save(new, frame, in: now.folder, picture: picture ?? keepsPictures)
                lock.withLock { waiting -= 1 }
                then?(kept)
            }
        }
    }

    // MARK: On the queue of the lines

    private func start(facts: [String], demo: Bool, clock: Double, date: Date) {
        finish()
        let news = settleOld()
        let info = Bundle.main.infoDictionary ?? [:], system = ProcessInfo.processInfo.operatingSystemVersion
        #if DEBUG
        let debug = true
        #else
        let debug = false
        #endif
        #if targetEnvironment(macCatalyst)
        let name = "macOS"
        #else
        let name = "iOS"
        #endif
        do {
            let folder = try library.create()
            let head = SessionHead(id: folder.id, begun: date, app: info["CFBundleShortVersionString"] as? String ?? "?", build: info["CFBundleVersion"] as? String ?? "?",
                                   debug: debug, system: "\(name) \(system.majorVersion).\(system.minorVersion).\(system.patchVersion)",
                                   model: Self.model, demo: demo, facts: facts)
            try folder.write(head)
            try Data().write(to: folder.course)
            open = Open(folder: folder, head: head, file: try FileHandle(forWritingTo: folder.course), begun: clock)
        } catch {
            Self.loggers[.error]?.error("Kein Protokoll möglich: \((error as NSError).code)")
            return
        }
        for entry in early where clock - entry.t < 10 { take(entry) } // the rest belongs to the end of the session before
        early = []
        take(Entry(t: clock, kind: .app, text: "Sitzung \(open?.folder.id ?? "")", data: [
            "app": .text(info["CFBundleShortVersionString"] as? String ?? "?"), "demo": .flag(demo), "pictures": .flag(keepsPictures),
            "facts": .list(facts.map(Value.text))]))
        for (text, data) in news { take(Entry(t: clock, kind: .problem, text: text, data: data)) }
        let state = Self.condition
        take(Entry(t: clock, kind: .app, text: "Zustand des Geräts", data: state))
        let id = open?.folder.id
        pictures.async { [self] in
            saidFull = false
            bytes = library.prune(sessions: Self.mostSessions, bytes: Self.mostBytes, keeping: id)
        }
    }

    /// Sessions without an end: whatever ended the app had no time to say so
    private func settleOld() -> [(String, [String: Value])] {
        var news: [(String, [String: Value])] = []
        for folder in library.folders() {
            guard var head = folder.readHead(), head.state == .running || head.state == .background else { continue }
            let entries = folder.entries(), last = entries.last?.t ?? 0
            if head.state == .running {
                let warned = entries.contains { $0.data?["memoryWarning"] == true && last - $0.t < 60 }
                news.append(("Sitzung \(folder.id) brach im Vordergrund ab: Absturz, beendet von iOS, von Hand oder von Xcode", [
                    "session": .text(folder.id), "memoryWarning": .flag(warned), "last": .text(entries.last { $0.kind != .performance }?.text ?? ""), "t": .number(last, digits: 1)]))
            }
            head.state = head.state == .running ? .broken : .ended
            head.duration = head.duration ?? last
            try? folder.write(head)
        }
        return news
    }

    private func take(_ entry: Entry) {
        guard let begun = open?.begun else {
            // The newest ones belong to the session that is about to begin
            if early.count >= 50 { early.removeFirst() }
            early.append(entry)
            return
        }
        var entry = entry
        entry.t -= begun
        // How it came to that belongs before the line that says what happened
        if entry.kind == .unclear || entry.kind == .problem || entry.data?["lost"] == true || entry.data?["history"] == true, let past = history.take(at: entry.t) { put(past) }
        put(entry)
        if entry.kind.urgent { flush(hard: true) } else if !flushPlanned {
            flushPlanned = true
            queue.asyncAfter(deadline: .now() + 1) { [self] in flush() }
        }
    }

    private func put(_ entry: Entry) {
        for e in journal.add(entry) {
            Self.mirror(e)
            buffer.append(Journal.line(e))
        }
    }

    /// Handed over to iOS the lines survive a crash of the app, with `hard` also one of the phone
    private func flush(hard: Bool = false) {
        flushPlanned = false
        guard !buffer.isEmpty, let now = open else { return }
        defer { buffer = Data() }
        guard now.written < Self.longestCourse else { return }
        do {
            try now.file.write(contentsOf: buffer)
            open?.written += buffer.count
            if hard { try now.file.synchronize() }
        } catch { Self.loggers[.error]?.error("Protokoll nicht geschrieben: \((error as NSError).code)") }
    }

    private func finish() {
        guard var now = open else { return }
        closeJournal()
        now.head.state = .ended
        now.head.duration = CACurrentMediaTime() - now.begun
        try? now.folder.write(now.head)
        try? now.file.close()
        open = nil
        history = FrameHistory()
        journal = Journal()
    }

    private func closeJournal() {
        for e in journal.close() { buffer.append(Journal.line(e)) }
        flush(hard: true)
    }

    private func mark(_ state: SessionHead.State) {
        guard var now = open else { return }
        closeJournal()
        now.head.state = state
        now.head.duration = state == .running ? nil : CACurrentMediaTime() - now.begun
        open?.head = now.head
        try? now.folder.write(now.head)
    }

    // MARK: On the queue of the pictures

    private func save(_ moment: Moment, _ frame: CameraFrame, in folder: SessionFolder, picture: Bool) -> Kept {
        guard FileManager.default.fileExists(atPath: folder.url.path) else { return .nothing } // deleted meanwhile
        let keep = picture && hasRoom(folder, asked: moment.reason == Self.reported)
        do {
            let png = keep ? PictureFile.png(frame.image) : nil
            if keep, png == nil { note(.error, "Bild zu Moment \(moment.number) nicht kodiert") }
            bytes += try folder.write(moment, png: png, depth: keep ? frame.depth : nil)
            return png == nil ? .noPicture : .all
        } catch {
            note(.error, "Moment \(moment.number) nicht gespeichert (\((error as NSError).code))")
            return .nothing
        }
    }

    private func hasRoom(_ folder: SessionFolder, asked: Bool) -> Bool {
        let one = 4_000_000, most = Self.mostBytes + (asked ? Self.reserve : 0)
        if bytes + one > most { bytes = library.prune(sessions: Self.mostSessions, bytes: most - one, keeping: folder.id) }
        let free = Self.freeBytes ?? .max
        if bytes + one <= most, free >= (asked ? Self.leastSpare : Self.spareBytes) { return true }
        if !saidFull || asked {
            saidFull = true
            note(.app, "Keine Bilder mehr, der Platz reicht nicht", ["freeMB": .number(Double(free / 1_000_000)), "logsMB": .number(Double(bytes / 1_000_000))])
        }
        return false
    }

    // MARK: For the menu

    /// Newest first
    func sessions() async -> [SessionInfo] {
        await withCheckedContinuation { answer in
            queue.async { [self] in
                flush()
                let current = open?.folder.id
                DispatchQueue.global(qos: .userInitiated).async { [self] in
                    answer.resume(returning: library.folders().reversed().map { folder in
                        var info = folder.info
                        if info.id == current { info.running = true; info.endedProperly = true }
                        return info
                    })
                }
            }
        }
    }

    func entries(of session: SessionInfo) async -> [Entry] {
        await withCheckedContinuation { answer in
            queue.async { [self] in
                flush()
                let folder = library.folders().first { $0.id == session.id }
                DispatchQueue.global(qos: .userInitiated).async { answer.resume(returning: folder?.entries() ?? []) }
            }
        }
    }

    /// A zip in the ShareFolder, after everything that waits has been written. nil if there is nothing or it fails.
    func archive(_ sessions: [SessionInfo]) async -> URL? {
        let wanted = Set(sessions.map(\.id))
        return await withCheckedContinuation { answer in
            pictures.async { [self] in
                queue.sync { flush() }
                answer.resume(returning: zip(library.folders().filter { wanted.contains($0.id) }))
            }
        }
    }

    private func zip(_ folders: [SessionFolder]) -> URL? {
        guard let first = folders.first else { return nil }
        let files = FileManager.default, place = ShareFolder.url
        let name = "wuerfelradar-\(folders.count == 1 ? first.id : "\(folders.count)-protokolle")"
        let staging = place.appendingPathComponent(name, isDirectory: true), target = place.appendingPathComponent("\(name).zip")
        do {
            try ShareFolder.anew()
            try files.createDirectory(at: staging, withIntermediateDirectories: true)
            defer { try? files.removeItem(at: staging) }
            // Copies share their blocks with the originals and cost no space
            for folder in folders { try files.copyItem(at: folder.url, to: staging.appendingPathComponent(folder.id)) }
            var trouble: NSError?, failed: Error?
            // The only way of iOS to make a zip without a library. The file is gone when the block returns.
            NSFileCoordinator().coordinate(readingItemAt: staging, options: .forUploading, error: &trouble) { url in
                do { try files.copyItem(at: url, to: target) } catch { failed = error }
            }
            if let error = trouble ?? failed { throw error }
            return target
        } catch {
            note(.error, "Archiv nicht erstellt (\((error as NSError).code))")
            return nil
        }
    }

    /// If the running session is among them, a new one begins. Copies made for sharing go as well.
    func delete(_ sessions: [SessionInfo]) async {
        let wanted = Set(sessions.map(\.id))
        await withCheckedContinuation { (answer: CheckedContinuation<Void, Never>) in
            pictures.async { [self] in
                ShareFolder.clear()
                queue.sync {
                    let current = open.flatMap { wanted.contains($0.folder.id) ? $0.head : nil }
                    if current != nil { finish() }
                    for folder in library.folders() where wanted.contains(folder.id) { try? FileManager.default.removeItem(at: folder.url) }
                    if let current { start(facts: current.facts, demo: current.demo, clock: CACurrentMediaTime(), date: Date()) }
                }
                bytes = library.folders().reduce(0) { $0 + $1.bytes }
                answer.resume()
            }
        }
    }

    // MARK: The phone around the app

    private func watch() {
        guard lock.withLock({ watching ? false : { watching = true; return true }() }) else { return }
        let center = NotificationCenter.default
        func on(_ name: Notification.Name, _ then: @escaping @Sendable (Recorder) -> Void) {
            center.addObserver(forName: name, object: nil, queue: nil) { [weak self] _ in if let self { then(self) } }
        }
        on(UIApplication.didBecomeActiveNotification) { $0.note(.app, "App aktiv") }
        on(UIApplication.willResignActiveNotification) { $0.note(.app, "App nicht mehr aktiv") }
        on(UIApplication.willEnterForegroundNotification) { me in
            me.note(.app, "App kommt in den Vordergrund")
            me.queue.async { me.mark(.running) }
        }
        // iOS stops the app right after these two return, so here the caller has to wait
        on(UIApplication.didEnterBackgroundNotification) { me in
            me.note(.app, "App im Hintergrund")
            me.queue.sync { me.mark(.background) }
        }
        on(UIApplication.willTerminateNotification) { me in
            me.note(.app, "App wird beendet")
            me.queue.sync { me.finish() }
        }
        on(UIApplication.didReceiveMemoryWarningNotification) { me in
            me.note(.problem, "iOS warnt: zu wenig Speicher", Self.condition.merging(["memoryWarning": true]) { $1 })
        }
        on(ProcessInfo.thermalStateDidChangeNotification) { $0.note(.app, "Wärme: \(Self.heat)", ["thermal": .text(Self.heat)]) }
        on(.NSProcessInfoPowerStateDidChange) { me in
            let low = ProcessInfo.processInfo.isLowPowerModeEnabled
            me.note(.app, "Stromsparmodus \(low ? "an" : "aus")", ["lowPower": .flag(low)])
        }
    }

    private static var heat: String {
        switch ProcessInfo.processInfo.thermalState {
        case .nominal: "normal"
        case .fair: "leicht erhöht"
        case .serious: "hoch"
        case .critical: "kritisch"
        @unknown default: "unbekannt"
        }
    }

    private static var condition: [String: Value] {
        var d: [String: Value] = ["thermal": .text(heat), "lowPower": .flag(ProcessInfo.processInfo.isLowPowerModeEnabled)]
        if let free = freeBytes { d["freeMB"] = .number(Double(free / 1_000_000)) }
        if let memory = freeMemory { d["memoryMB"] = .number(memory, digits: 0) }
        return d
    }

    private static var freeBytes: Int64? {
        // A new URL every time: it would remember the first answer
        let home = URL(fileURLWithPath: NSHomeDirectory())
        return (try? home.resourceValues(forKeys: [.volumeAvailableCapacityForImportantUsageKey]))?.volumeAvailableCapacityForImportantUsage
    }

    /// What the app may still use before iOS ends it, MB
    static var freeMemory: Double? {
        #if targetEnvironment(macCatalyst)
        nil
        #else
        Double(os_proc_available_memory()) / 1_000_000
        #endif
    }

    /// iPhone18,1 or the like. The name of the device often is that of a person and is never asked for.
    private static let model: String = {
        var system = utsname()
        uname(&system)
        return withUnsafeBytes(of: &system.machine) { String(decoding: $0.prefix { $0 != 0 }, as: UTF8.self) }
    }()

    // MARK: Console

    private static let loggers = Dictionary(uniqueKeysWithValues: Entry.Kind.allCases.map {
        ($0, Logger(subsystem: "io.github.sxxs.wuerfelradar", category: $0.rawValue))
    })

    /// What the app writes by itself holds nothing personal, so it may be read in the console. What the player has typed
    /// stays out: iOS keeps the console in a store that nobody can delete from here.
    private static func mirror(_ entry: Entry) {
        guard let logger = loggers[entry.kind], entry.text != FrameHistory.text else { return }
        let line = entry.console
        switch entry.kind {
        case .error, .problem: logger.error("\(line, privacy: .public)")
        case .performance: logger.debug("\(line, privacy: .public)")
        default: logger.notice("\(line, privacy: .public)")
        }
    }
}
