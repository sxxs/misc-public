import Foundation
import RadarTypes

public enum Phase: Equatable, Sendable { case corners, empty, colors, pattern, clearing, rebuild }

/// What the app has to do. `speak` after a `play` in the same list waits until the score has ended; nothing waits for speech.
public enum Effect: Equatable, Sendable {
    case play(Score), speak(String), log(String), holdLook(Bool)
}

/// The whole game without camera, clock and speaker. Every call takes the time in seconds (monotonic, the same clock
/// everywhere) and returns what the app has to do, in this order.
public struct Game: Sendable {
    public var settings: Settings {
        didSet {
            frames = [] // frames seen with other thresholds do not fit together
            // The copy that lies there may be right now. The rest starts anew with every step of a slider.
            guard phase == .rebuild, !settings.judgesLike(oldValue) else { return }
            changed = true
            restingSince = max(restingSince, clock)
            if told { told = false; message = "" }
        }
    }
    public private(set) var phase = Phase.corners
    /// The player has tapped, the pattern is stored as soon as the sheet rests
    public private(set) var wantsStore = false
    public private(set) var learned: [LearnedColor]?
    public private(set) var pattern: [Piece]?
    public private(set) var verdict: Verdict?
    /// What the last picture looked at shows, for the diagnosis
    public private(set) var live: Sight?
    public private(set) var round = 0
    public private(set) var checks = 0
    /// Share of the sheet that has changed since it last came to rest, percent
    public private(set) var motion = 0.0
    /// The sheet rests and pictures are being collected for a decision
    public private(set) var measuring = false
    /// A sheet that is set anew now would take the round along: places are stored in sheet coordinates
    public var keepsPattern: Bool { pattern != nil && !crooked && (phase == .clearing || phase == .rebuild || waiting != nil) }
    /// The player has just been told to set the sheet anew
    public var asksForSheet: Bool { phase != .corners && hint.contains(Self.again) }

    /// News for the player, empty most of the time: what the app has seen, or why it cannot see.
    /// `hint` contains it already.
    public var note: String { trouble?.text ?? message }

    private var message = ""
    private var trouble: (text: String, since: Double)?
    /// The player has heard that this trouble prevents an answer
    private var complained = false
    private var tappedAt = -Double.infinity
    /// Something has moved since the last check, so there is something new to judge
    private var changed = false
    /// The player has been told that the copy is unclear, once is enough
    private var told = false
    private var busyUntil = -Double.infinity
    private var clock = -Double.infinity
    private var reference: [Float]?
    private var restingSince = 0.0
    private var frames: [Sight] = []
    /// `drift()` when the sheet was found empty and when the pattern was stored. Both are replaced when it is set anew.
    private var placedDrift: Double?, storedDrift: Double?
    /// The sheet had already slipped when the pattern was stored, so its places do not belong to the paper
    private var crooked = false
    private var size: SheetSize?
    /// Where the round goes on as soon as the sheet is set again, nil without such a round
    private var waiting: Phase?
    /// Where the edge lies in the first pictures after the sheet was set anew: the old value belongs to the corners set
    /// before. nil when that is known.
    private var settling: [Double?]?
    /// `storedDrift` comes from setting the sheet anew, not from storing the pattern
    private var realigned = false
    /// Why the pattern is gone, said until the next pattern is asked for
    private var farewell = ""

    /// s after a movement before pictures are worth looking at
    private static let settle = 0.25
    /// cm
    private static let driftLimit = 1.0
    /// Part of every sentence that sends the player back to the corners
    private static let again = "das Blatt neu aus"
    private static let slipped = "Das Blatt oder das iPhone ist verrutscht. Richte \(again)."
    private static let strange = "Ich sehe eine Hand oder etwas neben dem Blatt. Ist es verrutscht, richte \(again)."
    private static let otherSize = "Das Blatt liegt anders herum als vorher. Das alte Muster gilt nicht mehr."

    public init(settings: Settings) { self.settings = settings }

    // MARK: Texts

    public var title: String {
        switch phase {
        case .corners: "Sitzen die Ecken?"
        case .empty: "Blatt leer?"
        case .colors: "Farben lernen"
        case .pattern: wantsStore ? "Moment …" : "Muster legen, dann tippen"
        case .clearing: "Abräumen"
        case .rebuild: "Nachbauen"
        }
    }

    /// The line below the title: news first, then what to do
    public var hint: String {
        if let trouble { return trouble.text }
        if message.isEmpty { return task }
        // Whoever has to do something about the message must not read at once that a tap is enough
        return phase == .rebuild || (phase == .clearing && told) ? message : "\(message) \(task)"
    }

    /// What the player has to do now
    public var task: String { task(of: phase) }

    private func task(of phase: Phase) -> String {
        switch phase {
        case .corners: "Die vier Punkte gehören auf die Ecken des leeren Blatts. Zieh sie zurecht, wenn sie danebenliegen. Passt das Blatt nicht ins Bild, dreh das iPhone quer."
        case .empty: "Es darf nichts auf dem Blatt liegen."
        case .colors: "Leg je ein rotes, gelbes, grünes und blaues Teil mit Abstand auf das Blatt. Dann Hand weg."
        case .pattern: wantsStore ? "Hände weg, ich schaue." : "2 bis 3 Teile. Tippe leicht auf das Bild, damit das iPhone nicht verrutscht."
        case .clearing: "Falsch gemerkt? Tippe noch einmal auf das Bild."
        case .rebuild: "\(count(pattern?.count ?? 0)), dann Hand weg."
        }
    }

    /// A tap would store the pattern
    public var canTap: Bool { (phase == .pattern || phase == .clearing) && !wantsStore && clock >= busyUntil }

    // MARK: What the player does

    /// The player has confirmed the corners. Colours learned before stay valid. So does the pattern of a running round
    /// if the sheet has the same size as before; its front edge must be the same one, too (see Sheet.facing).
    public mutating func sheetPlaced(now: Double, size new: SheetSize) -> [Effect] {
        let next = waiting, same = new == size
        waiting = nil
        size = new
        if let next, same {
            settling = []
            realigned = true
            // Whatever lies there is looked at anew, a finished copy as well
            go(next, now, next == .rebuild ? "Das Muster gilt noch: \(task(of: next))" : "Das Muster gilt noch.")
            return [.holdLook(true), .log("Blatt neu ausgerichtet, das Muster bleibt")]
        }
        forget()
        farewell = next == nil ? "" : Self.otherSize
        go(.empty, now, farewell)
        return [.holdLook(false)] + (next == nil ? [] : [.speak(farewell), .log("Blatt in anderer Größe, das Muster verfällt")])
    }

    /// Back to the corners. A running round waits for them.
    @discardableResult
    public mutating func forgetSheet(now: Double) -> [Effect] {
        let next = !keepsPattern ? nil : phase == .corners ? waiting : phase, round = pattern, edge = storedDrift
        forget()
        if next != nil { (waiting, pattern, storedDrift) = (next, round, edge) }
        trouble = nil // it was about the sheet as it lay
        complained = false
        go(.corners, now)
        return [.holdLook(false)]
    }

    public mutating func learnAgain(now: Double) -> [Effect] {
        guard phase != .corners else { return [] }
        forget()
        learned = nil
        go(.empty, now)
        return [.holdLook(false), .log("Farben werden neu gelernt")]
    }

    public mutating func newPattern(now: Double) -> [Effect] {
        if phase == .corners { forget() }
        guard phase == .pattern || phase == .clearing || phase == .rebuild else { return [] }
        forget()
        go(.pattern, now)
        return []
    }

    /// "Muster merken". The tap shakes the phone, so the rest starts anew.
    public mutating func tap(now: Double) -> [Effect] {
        clock = max(clock, now)
        guard canTap else { return [] }
        go(.pattern, now)
        wantsStore = true
        complained = false
        tappedAt = now
        return []
    }

    // MARK: One picture

    /// `eyes` is nil when the picture shows nothing of the sheet. `trackingTrouble` says why the position of the phone
    /// is uncertain. `always` looks at every picture, for the diagnosis.
    public mutating func step(now: Double, eyes: Eyes?, trackingTrouble: String?, always: Bool) -> [Effect] {
        if now - clock > 1 { // the camera was away, the sheet may have changed meanwhile
            restart(now)
            if wantsStore { tappedAt = now }
        }
        clock = now
        if let trackingTrouble { return lost(trackingTrouble, now) }
        var effects: [Effect] = []
        if let was = trouble {
            trouble = nil
            complained = false
            if phase != .corners { effects.append(.log("Lage wieder sicher nach \(decimal(now - was.since)) s")) }
        }
        guard phase != .corners, let eyes else {
            blind(now)
            return effects
        }

        effects += settleEdge(eyes)

        // Rest: nothing on the sheet differs from the picture since the last motion
        let seen = eyes.sample()
        motion = changedShare(reference, seen, settings)
        if motion > settings.motionShare {
            reference = seen
            restingSince = now
            frames = []
            changed = true
            if told { told = false; message = "" }
        }
        let still = now - restingSince
        let wanted = (phase != .pattern || wantsStore) && (phase != .rebuild || changed)
        measuring = wanted && still > Self.settle && now >= busyUntil
        if measuring || always {
            let sight = eyes.look(colors: learned, settings: settings)
            live = sight
            if measuring {
                frames.append(sight)
                if frames.count > max(1, settings.frames) { frames.removeFirst() }
            }
        }
        guard measuring, still >= settings.stillTime, frames.count >= settings.frames else {
            guard overdue else { return effects }
            wantsStore = false
            return effects + unclear("Ich habe nichts gemerkt, zu viel Bewegung.", now)
        }
        return effects + decide(combine(frames), still: still, eyes: eyes, now: now)
    }

    private mutating func decide(_ seen: Result<[Piece], Trouble>, still: Double, eyes: Eyes, now: Double) -> [Effect] {
        switch phase {
        case .corners:
            return []

        case .empty:
            guard case .success(let pieces) = seen, pieces.isEmpty else {
                message = frames.last?.raised == true ? Trouble.odd.text
                    : "Ich sehe noch etwas Farbiges. Wenn es der Tisch ist: Richte \(Self.again), die Ecken etwas weiter innen."
                return []
            }
            placedDrift = eyes.drift()
            let log = Effect.log("Blatt leer. \(driftText(placedDrift))")
            guard learned == nil else { go(.pattern, now, farewell); return [log, .holdLook(true)] }
            go(.colors, now, farewell)
            return [log]

        case .colors:
            let pieces: [Piece]
            switch seen {
            case .success(let p): pieces = p
            case .failure(let why): message = reason(why, placedDrift, eyes); return []
            }
            switch learnColors(pieces) {
            case .failure(let problem):
                message = pieces.isEmpty ? "" : problem.text // nothing there yet is no news
                return []
            case .success(let colors):
                learned = colors
                let list = colors.map { "\(ColorInfo.of($0.color).name) \(decimal($0.hue.rounded().truncatingRemainder(dividingBy: 360), 0))°/\(decimal($0.saturation, 2))" }
                go(.pattern, now, "Farben gelernt.")
                return [play(.tick, now), .holdLook(true), .log("Farben: \(list.joined(separator: ", ")). Gesehen: \(describe(pieces))")]
            }

        case .pattern:
            wantsStore = false
            switch seen {
            case .failure(let why): return unclear(reason(why, placedDrift, eyes), now)
            case .success(let pieces) where pieces.isEmpty: return unclear("Ich sehe kein Teil.", now)
            case .success(let pieces):
                pattern = pieces
                verdict = nil
                checks = 0
                round += 1
                storedDrift = eyes.drift()
                realigned = false
                let text = rememberText(pieces)
                let far = storedDrift.map { $0.isFinite && $0 > Self.driftLimit } ?? false
                crooked = far || moved(placedDrift, storedDrift)
                go(.clearing, now, crooked ? "\(text) Achtung: \(Self.slipped) Dann leg das Muster noch einmal." : text)
                changed = false // the pattern may lie there as long as the players like
                return [.speak(text), .log("Runde \(round): \(text) \(describe(pieces)). \(driftText(storedDrift))")]
            }

        case .clearing:
            switch seen {
            case .success(let pieces) where pieces.isEmpty:
                let drift = eyes.drift()
                if moved(storedDrift, drift) { return doubt(Self.slipped, still, now, edgeText(drift)) }
                go(.rebuild, now)
                return [play(.tick, now)]
            case .success(let pieces) where changed && pieces.count < pattern?.count ?? 0:
                return doubt("Ich sehe noch \(count(pieces.count)).", still, now)
            case .failure(let why) where changed:
                return doubt(reason(why, storedDrift, eyes), still, now)
            default: return []
            }

        case .rebuild:
            // The same number of pieces starts the check, anything else is no answer yet
            let wanted = pattern?.count ?? 0
            if case .success(let pieces) = seen, pieces.count == wanted {
                guard still >= settings.checkTime else { return [] }
                // Distances to places on a sheet that has moved mean nothing
                let drift = eyes.drift()
                return moved(storedDrift, drift) ? doubt(Self.slipped, still, now, edgeText(drift)) : check(pieces, edgeText(drift), now)
            }
            switch seen {
            case .failure(let why): return doubt(reason(why, storedDrift, eyes), still, now)
            case .success(let pieces) where !pieces.isEmpty:
                return doubt("Ich sehe \(count(pieces.count)) statt \(wanted). Berühren oder verdecken sich zwei?", still, now)
            case .success:
                return []
            }
        }
    }

    private mutating func check(_ found: [Piece], _ edge: String, _ now: Double) -> [Effect] {
        let result = judge(pattern: pattern ?? [], found: found, tolerance: settings.tolerance)
        verdict = result
        checks += 1
        changed = false
        told = false
        measuring = false
        frames = []
        if result.won { go(.pattern, now, "Alles richtig!") } else { message = result.text }
        // Speech waits for the end of the tones, see Effect
        return [play(score(result, settings), now)] + (result.missing.isEmpty ? [] : [.speak(missingText(result.missing))]) + [
                .log("Runde \(round), Prüfung \(checks): \(result.text) Gesehen: \(describe(found)). \(edge)")]
    }

    // MARK: Helpers

    private mutating func forget() {
        pattern = nil
        verdict = nil
        live = nil
        storedDrift = nil
        reference = nil
        crooked = false
        waiting = nil
        settling = nil
        realigned = false
        farewell = ""
    }

    /// The first pictures of a sheet that was set anew say where its edge belongs, whatever lies on it. Later it may have
    /// been pushed already. It should lie at the corners just set: if it is farther off, or gone although this table has
    /// shown it before, 0 stays the reference, and every check finds the sheet slipped until the edge is back.
    private mutating func settleEdge(_ eyes: Eyes) -> [Effect] {
        guard var seen = settling else { return [] }
        seen.append(eyes.drift())
        settling = seen
        guard seen.count >= max(1, settings.frames) else { return [] }
        settling = nil
        let known = seen.compactMap { $0 }, clear = known.filter(\.isFinite).sorted()
        let edge = clear.count * 2 > seen.count ? clear[clear.count / 2] : known.first { !$0.isFinite }
        let shown = storedDrift?.isFinite == true, near = edge.map { $0.isFinite && $0 <= Self.driftLimit } ?? false
        storedDrift = near || (!shown && edge?.isFinite != true) ? edge : 0
        placedDrift = storedDrift
        return [.log("Nach dem Ausrichten: \(driftText(edge))")]
    }

    private mutating func go(_ next: Phase, _ now: Double, _ text: String = "") {
        phase = next
        message = text
        wantsStore = false
        told = false
        changed = true
        restart(now)
    }

    /// Only the time starts anew. The reference stays, so that a copy already judged is not judged again
    /// when nothing on the sheet has changed meanwhile.
    private mutating func restart(_ now: Double) {
        restingSince = now
        frames = []
        measuring = false
    }

    private mutating func blind(_ now: Double) {
        live = nil // its boxes belong to another picture
        restart(now)
    }

    private mutating func lost(_ text: String, _ now: Double) -> [Effect] {
        blind(now)
        var effects: [Effect] = []
        if trouble == nil, phase != .corners { effects.append(.log("Lage unsicher: \(text)")) }
        let since = trouble?.since ?? now
        trouble = (text, since)
        // Nobody looks at the screen while playing: whoever waits for an answer has to hear that there is none
        let waiting = !complained && (wantsStore || (phase == .rebuild && changed))
        if waiting, now - max(since, tappedAt) >= settings.unclearTime || overdue, now >= busyUntil {
            if wantsStore { message = "Ich habe nichts gemerkt." }
            wantsStore = false
            complained = true
            effects += [play(.unclear, now), .log("unklar: \(text)")]
        }
        return effects
    }

    private mutating func play(_ score: Score, _ now: Double) -> Effect {
        busyUntil = now + score.total + 0.05
        measuring = false
        return .play(score)
    }

    /// The player has waited for an answer to the tap for longer than any trouble may last
    private var overdue: Bool { wantsStore && clock - tappedAt >= 2 * settings.unclearTime && clock >= busyUntil }

    /// Said once and only when it lasts: the next pictures may be better
    private mutating func doubt(_ text: String, _ still: Double, _ now: Double, _ detail: String = "") -> [Effect] {
        guard still >= settings.unclearTime, !told else { return [] }
        told = true
        return unclear(text, now, detail)
    }

    private mutating func unclear(_ text: String, _ now: Double, _ detail: String = "") -> [Effect] {
        message = text
        let raised = frames.filter(\.raised).count, odd = frames.filter { !$0.odd.isEmpty }.count
        let who = raised + odd > 0 ? " Von \(frames.count) Bildern zeigen \(raised) laut LiDAR eine Hand, \(odd) nach der Farbe etwas Fremdes." : ""
        return [play(.unclear, now), .log("unklar: \(text)\(who)\(detail.isEmpty ? "" : " \(detail)")")]
    }

    /// The edge of the paper does not lie where it lay. Infinite both times: a table on which it cannot be seen.
    private func moved(_ then: Double?, _ now: Double?) -> Bool {
        guard let then, let now else { return false }
        return then.isFinite && now.isFinite ? abs(now - then) > Self.driftLimit : then.isFinite != now.isFinite
    }

    /// On a coloured table a sheet that has slipped shows the table where the app expects paper, which looks like a hand
    private func reason(_ why: Trouble, _ then: Double?, _ eyes: Eyes) -> String {
        guard why == .odd else { return why.text }
        if frames.last?.raised == true { return phase == .clearing ? Self.strange : why.text }
        return moved(then, eyes.drift()) ? Self.slipped : Self.strange
    }

    private static func amount(_ cm: Double?) -> String { cm.map { $0.isFinite ? "\(decimal($0)) cm" : "nicht gefunden" } ?? "nicht prüfbar" }
    private func driftText(_ cm: Double?) -> String { "Blattkante \(Self.amount(cm))\(cm?.isFinite == true ? " neben dem Soll" : "")" }
    private func edgeText(_ cm: Double?) -> String { "\(driftText(cm)), \(realigned ? "nach dem Ausrichten" : "beim Merken") \(Self.amount(storedDrift))" }

    private func describe(_ pieces: [Piece]) -> String {
        if pieces.isEmpty { return "nichts" }
        return pieces.map { p in
            var s = "\(p.color.map { ColorInfo.of($0).name } ?? "?") (\(decimal(p.x))|\(decimal(p.y)))"
            if let h = p.measuredHeight { s += " Höhe \(decimal(h)) cm" }
            return p.covered ? s + " verdeckt" : s
        }.joined(separator: ", ")
    }
}

public extension Settings {
    /// The same picture gives the same judgement. Waiting times and tones do not matter for that.
    func judgesLike(_ other: Settings) -> Bool {
        let values: [KeyPath<Settings, Double>] = [\.tolerance, \.margin, \.satMin, \.hueTolerance, \.skinSat, \.minArea, \.maxWidth, \.maxHeight, \.handHeight, \.handArea]
        return values.allSatisfy { self[keyPath: $0] == other[keyPath: $0] }
    }
}

private func count(_ n: Int) -> String { n == 1 ? "1 Teil" : "\(n) Teile" }

func decimal(_ x: Double, _ digits: Int = 1) -> String {
    String(format: "%.\(digits)f", x).replacingOccurrences(of: ".", with: ",")
}

/// Share of the sheet that differs between two brightness grids, in percent. Cells without a value are left out,
/// and each grid is compared relative to its mean, because the camera changes its exposure.
public func changedShare(_ a: [Float]?, _ b: [Float], _ settings: Settings) -> Double {
    guard let a, a.count == b.count else { return 100 }
    var n = 0, sumA: Float = 0, sumB: Float = 0
    for i in a.indices where a[i].isFinite && b[i].isFinite { n += 1; sumA += a[i]; sumB += b[i] }
    guard n > 0 else { return 100 }
    let ka = Float(n) / max(sumA, .leastNormalMagnitude), kb = Float(n) / max(sumB, .leastNormalMagnitude)
    let limit = Float(settings.motionDiff)
    var moved = 0
    for i in a.indices where a[i].isFinite && b[i].isFinite && abs(a[i] * ka - b[i] * kb) > limit { moved += 1 }
    return 100 * Double(moved) / Double(n)
}
