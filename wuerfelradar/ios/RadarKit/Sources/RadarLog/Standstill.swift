/// Notices that the player does not get on: the sheet rests, the app looks at it, and all that happens is a sentence on
/// the screen. The game itself says nothing about that, so without this the log would hold neither reason nor picture.
public struct Standstill: Sendable {
    /// s without success before a picture is worth keeping
    public static let patience = 8.0
    /// Reasons may alternate for minutes
    private static let mostMoments = 3

    public struct News: Equatable, Sendable {
        /// The sentence, when it is a new one
        public var line: String?
        /// Keep this picture
        public var moment = false
    }

    private var phase: String?
    private var said = "", saidAt = -Double.infinity
    private var since: Double?
    private var kept: Set<String> = []

    public init() {}

    /// After every picture. `phase` is nil where nobody can get stuck like this. `judged`: this picture belongs to a finished
    /// measurement, so `note` speaks of what it shows.
    public mutating func saw(phase new: String?, note: String, judged: Bool, now: Double) -> News {
        guard new == phase else {
            self = Standstill()
            phase = new
            said = note // still about the step before
            return News()
        }
        guard new != nil, judged else { return News() }
        guard !note.isEmpty else { // nothing there yet
            said = ""
            since = nil
            return News()
        }
        var news = News()
        if note != said, now - saidAt >= 1 {
            (said, saidAt) = (note, now)
            news.line = note
        }
        let begun = since ?? now
        since = begun
        if now - begun >= Self.patience, kept.count < Self.mostMoments, kept.insert(note).inserted {
            since = now
            news.moment = true
        }
        return news
    }
}
