import Foundation
import QuartzCore
import RadarGame
import RadarLog
import RadarTypes
import RadarVision

/// Eyes that remember what they were asked for: a judgement can only be checked later with exactly the same sight
final class WatchedEyes: Eyes {
    let eyes: FrameEyes
    private(set) var sight: Sight?
    private var edge: Double??
    init(_ eyes: FrameEyes) { self.eyes = eyes }

    func sample() -> [Float] { eyes.sample() }

    func look(colors: [LearnedColor]?, settings: Settings) -> Sight {
        let seen = eyes.look(colors: colors, settings: settings)
        sight = seen
        return seen
    }

    func drift() -> Double? {
        if let edge { return edge }
        let new = eyes.drift()
        edge = .some(new)
        return new
    }
}

/// Watches the game from outside and tells the recorder. Lives on the queue of the worker.
final class Witness {
    private let recorder = Recorder.shared

    /// What was seen since the sheet came to rest
    private var rest: (frames: [Sight], since: Double)?
    private var noted = "", notedAt = -Double.infinity
    private var standstill = Standstill()

    private var last: (frame: CameraFrame, field: Field?, ground: TableLook?, sight: Sight?, learned: [LearnedColor]?)?

    // since the last line about the performance
    private var since: Double?, pictures = 0, dropped = 0, looked = 0
    private var cost = 0.0, worst = 0.0, motion = 0.0

    private var settings: Settings
    private var settingsTicket = 0

    /// The menu has kept the pictures away, so a gap says nothing about the camera
    var paused = false

    init(settings: Settings) { self.settings = settings }

    // MARK: Pictures

    /// After every picture. `eyes` is nil without a field.
    func saw(_ frame: CameraFrame, eyes: WatchedEyes?, before: Game, after: Game, effects: [Effect], cost: Double) {
        if let last, frame.time - last.frame.time > 1 {
            if !paused { recorder.note(.camera, "\(german(frame.time - last.frame.time)) s lang kein Bild") }
            since = nil
        }
        paused = false
        let sight = eyes?.sight
        last = (frame, eyes?.eyes.field, eyes?.eyes.ground, sight, before.learned)
        recorder.frame(FrameState(t: frame.time, motion: after.motion, pieces: sight.map(Self.short), odd: sight?.odd.count,
                                  raised: sight?.raised, tracking: frame.trackingReason, cost: cost))
        perform(frame, after, sight != nil, cost)

        let unclear = effects.contains(.play(.unclear))
        let decided = unclear || before.phase != after.phase || before.checks != after.checks
        if let eyes { measure(eyes, frame.time, before, after, decided) }
        compare(before, after, effects, unclear: unclear, blind: frame.tracking != .normal, drift: eyes.map { $0.drift } )

        guard let seen = eyes?.eyes, let field = seen.field else { return }
        func keep(_ reason: String) {
            recorder.moment(reason, frame: frame, field: field, ground: seen.ground, settings: before.settings, learned: before.learned,
                            pattern: after.pattern ?? before.pattern, sight: sight)
        }
        if after.checks > before.checks { keep("Urteil") }
        else if after.round > before.round { keep("Muster gemerkt") }
        else if before.learned == nil, after.learned != nil { keep("Farben gelernt") }
        else if before.phase == .clearing, after.phase == .rebuild { keep("Abgeräumt") } // a pale piece or a hand may still lie there
        if unclear { keep("unklar") }

        let empties = after.phase == .empty, waits = (empties || after.phase == .colors) && before.phase == after.phase
        let news = standstill.saw(phase: waits ? "\(after.phase)" : nil, note: after.note, judged: after.measuring && settled(after, frame.time), now: frame.time)
        if let line = news.line { recorder.note(empties ? .sheet : .colors, line, ["phase": .text("\(after.phase)")]) }
        if news.moment {
            let reason = empties ? "\(field.kind.name) nicht leer" : "Farben nicht gelernt"
            recorder.note(.problem, "\(reason): \(after.note)", ["phase": .text("\(after.phase)")])
            keep(reason)
        }
    }

    /// The pictures of the present rest were enough for the game to say something
    private func settled(_ game: Game, _ now: Double) -> Bool {
        rest.map { $0.frames.count >= game.settings.frames && now - $0.since >= game.settings.stillTime - 0.25 } ?? false
    }

    private func perform(_ frame: CameraFrame, _ game: Game, _ sight: Bool, _ cost: Double) {
        guard let begun = since else {
            (since, pictures, dropped, looked, self.cost, worst, motion) = (frame.time, 0, 0, 0, 0, 0, 0)
            return
        }
        pictures += 1
        dropped += frame.dropped
        looked += sight ? 1 : 0
        self.cost += cost
        worst = max(worst, cost)
        motion = max(motion, game.motion)
        let time = frame.time - begun
        guard time >= 5 else { return }
        let rate = Double(pictures) / time, mean = self.cost / Double(pictures) * 1000
        var data: [String: Value] = [
            "rate": .number(rate, digits: 1), "dropped": .number(Double(dropped)), "looked": .number(Double(looked)),
            "cost": .number(mean, digits: 1), "worst": .number(worst * 1000, digits: 1),
            "motion": .number(game.motion, digits: 2), "mostMotion": .number(motion, digits: 2)]
        if let memory = Recorder.freeMemory { data["memoryMB"] = .number(memory, digits: 0) }
        if let look = frame.look { data["look"] = .look(look) }
        recorder.note(.performance, "\(german(rate)) Bilder/s, \(dropped) ausgelassen, \(german(mean, 0)) ms je Bild, höchstens \(german(worst * 1000, 0))", data)
        since = nil
    }

    /// One line per measurement: as soon as enough pictures of a resting sheet agree, and again when they show something else
    private func measure(_ eyes: WatchedEyes, _ now: Double, _ before: Game, _ after: Game, _ decided: Bool) {
        // In the diagnosis the app also looks at a sheet that does not rest
        guard let sight = eyes.sight, after.measuring || decided else {
            rest = nil
            noted = ""
            return
        }
        var (frames, since) = rest ?? ([], now)
        frames.append(sight)
        if frames.count > max(1, after.settings.frames) { frames.removeFirst() }
        rest = (frames, since)

        let result = combine(frames), still = now - since
        var pieces = sight.pieces, state = "eindeutig"
        switch result {
        case .success(let all): pieces = all
        case .failure(let why): state = why.text
        }
        let line = "\(Self.words(pieces)), \(state)"
        // The game starts to look 0.25 s after a movement
        let ready = frames.count >= after.settings.frames && still >= after.settings.stillTime - 0.25
        guard decided || (ready && line != noted && now - notedAt >= 1) else { return }
        noted = line
        notedAt = now
        recorder.note(.measure, "Messung: \(line)", [
            "phase": .text("\(before.phase)"), "pieces": .pieces(pieces), "odd": .pieces(sight.odd),
            "oddFrames": .number(Double(frames.filter { !$0.odd.isEmpty }.count)), "raisedFrames": .number(Double(frames.filter(\.raised).count)),
            "frames": .number(Double(frames.count)), "still": .number(still, digits: 2), "motion": .number(after.motion, digits: 2),
            "drift": .drift(eyes.drift())])
    }

    // MARK: Changes of the game

    /// The game says in `log` what it means; the numbers come from its state
    private func compare(_ before: Game, _ after: Game, _ effects: [Effect], unclear: Bool = false, blind: Bool = false, drift: (() -> Double?)? = nil) {
        var texts = effects.compactMap { if case .log(let text) = $0 { text } else { nil } }
        func text(_ other: String) -> String { texts.isEmpty ? other : texts.removeFirst() }

        if after.checks > before.checks, let verdict = after.verdict {
            recorder.note(.verdict, text(verdict.text), [
                "round": .number(Double(after.round)), "check": .number(Double(after.checks)), "won": .flag(verdict.won),
                "tolerance": .number(before.settings.tolerance), "missing": .list(verdict.missing.map { .text($0.rawValue) }),
                "items": .list(verdict.items.map(Value.item)), "pattern": .pieces(before.pattern ?? []), "drift": .drift(drift?())])
        } else if after.round > before.round, let pattern = after.pattern {
            recorder.note(.phase, text("Muster gemerkt"), ["round": .number(Double(after.round)), "pattern": .pieces(pattern), "drift": .drift(drift?())])
            if after.asksForSheet { recorder.note(.problem, "Schon beim Merken verrutscht", ["drift": .drift(drift?())]) }
        } else if before.learned == nil, let learned = after.learned {
            recorder.note(.colors, text("Farben gelernt"), ["colors": .colors(learned)])
        } else if unclear {
            // The reason comes last, after what the game had to say before
            let reason = texts.popLast() ?? after.note
            for t in texts { recorder.note(.tracking, t) }
            texts = []
            recorder.note(.unclear, reason, ["phase": .text("\(before.phase)"), "said": .text(after.note), "round": .number(Double(after.round)), "drift": .drift(blind ? nil : drift?())])
        }
        for t in texts { recorder.note(t.hasPrefix("Lage") ? .tracking : before.phase == .empty ? .sheet : .app, t) }
        if before.phase != after.phase {
            recorder.note(.phase, "\(before.phase) → \(after.phase)", ["from": .text("\(before.phase)"), "to": .text("\(after.phase)"), "round": .number(Double(after.round))])
        }
    }

    // MARK: Commands

    func did(_ kind: Entry.Kind, _ text: String, before: Game, after: Game, effects: [Effect]) {
        recorder.note(kind, text, ["phase": .text("\(before.phase)")])
        compare(before, after, effects)
    }

    func tapped(before: Game, after: Game, effects: [Effect]) {
        let what = after.wantsStore && !before.wantsStore ? "Tipp: Muster merken" : before.phase == .rebuild && !effects.isEmpty ? "Tipp: Urteil noch einmal" : "Tipp ohne Wirkung"
        recorder.note(.tap, what, ["phase": .text("\(before.phase)"), "canTap": .flag(before.canTap), "canRepeat": .flag(before.canRepeat), "wantsStore": .flag(before.wantsStore)])
        compare(before, after, effects)
    }

    /// `still` is the frozen picture in which somebody has set the corners by hand, `error` how well A4 fits them if the plane
    /// of the table was not known
    func placed(_ field: Field, error: Double?, still: CameraFrame?, before: Game, after: Game, effects: [Effect]) {
        guard let frame = still ?? last?.frame else { return }
        let view = SheetView(sheet: field.sheet, camera: frame.camera), s = field.sheet.size
        var data: [String: Value] = [
            "field": .text(field.kind.rawValue), "byHand": .flag(still != nil), "width": .number(s.width), "depth": .number(s.depth),
            "outline": .list(field.outline.map { [.number($0.x, digits: 1), .number($0.y, digits: 1)] }),
            "corners": .list(field.outline.map { p in view.toImage(p.x, p.y).map { [.number($0.x, digits: 1), .number($0.y, digits: 1)] } ?? "hinter der Kamera" }),
            "cameraHeight": .number(view.cameraOnSheet.z, digits: 1), "angle": .number(view.angle, digits: 1), "whole": .flag(view.sees(field, rim: 0))]
        if let error { data["error"] = .number(error, digits: 2) }
        if !field.marks.isEmpty {
            data["marks"] = .list(field.marks.map { m in
                ["color": .text(m.color?.rawValue ?? "?"), "hue": .number(m.hue, digits: 0), "saturation": .number(m.saturation, digits: 2)] })
        }
        recorder.note(.sheet, "\(field.kind.name) gesetzt: \(german(s.width)) × \(german(s.depth)) cm, Kamera \(german(view.cameraOnSheet.z, 0)) cm hoch, Blick \(german(view.angle, 0))° steil", data)
        compare(before, after, effects)
        recorder.moment("\(field.kind.name) gesetzt", frame: frame, field: field, ground: nil, settings: after.settings, learned: after.learned, pattern: after.pattern, sight: nil)
    }

    /// `then` hears what has been kept, always
    func reported(_ choice: String, words: String, picture: Bool, game: Game, then: @escaping @Sendable (Recorder.Kept) -> Void) {
        var data: [String: Value] = ["phase": .text("\(game.phase)"), "round": .number(Double(game.round)), "said": .text(game.hint)]
        if !words.isEmpty { data[Entry.typed] = .text(words) }
        recorder.note(.problem, "Gemeldet: \(choice)", data)
        guard let last else { return then(.noPicture) }
        recorder.moment(Recorder.reported, frame: last.frame, field: last.field, ground: last.ground, settings: game.settings, learned: last.learned, pattern: game.pattern, sight: last.sight,
                        picture: picture, then: then)
    }

    /// The coordinates of ARKit were a little off, the marks have told by how much
    func followed(from old: Field, to new: Field) {
        func corners(_ f: Field) -> [Vec3] { f.outline.map { p in
            func at(_ o: Double, _ r: Double, _ b: Double) -> Double { o + (p.x * r + p.y * b) / 100 }
            let s = f.sheet
            return Vec3(at(s.origin.x, s.right.x, s.back.x), at(s.origin.y, s.right.y, s.back.y), at(s.origin.z, s.right.z, s.back.z))
        } }
        let far = zip(corners(old), corners(new)).map { a, b in 100 * hypot(hypot(a.x - b.x, a.y - b.y), a.z - b.z) }.max() ?? 0
        recorder.note(.sheet, "Feld still nachgeführt: \(german(far)) cm", ["by": .number(far, digits: 2)])
    }

    /// Whoever drags a slider changes the value many times: only where it stops is worth a line.
    /// Returns what has to be done in a second, on the same queue.
    func changed(to new: Settings) -> () -> Void {
        settingsTicket += 1
        let ticket = settingsTicket
        return { [weak self] in
            guard let self, ticket == settingsTicket else { return }
            for c in settings.changes(to: new) {
                recorder.note(.setting, "\(c.name): \(c.old) → \(c.new)", ["name": .text(c.name), "old": .number(c.old), "new": .number(c.new, digits: 3)])
            }
            settings = new
        }
    }

    // MARK: Words

    /// "rot, 2 × grün"
    private static func words(_ pieces: [Piece]) -> String {
        let groups = (PieceColor.allCases.map { Optional($0) } + [nil]).compactMap { color -> String? in
            let n = pieces.filter { $0.color == color }.count, name = color.map { ColorInfo.of($0).name } ?? "ohne Farbe"
            return n == 0 ? nil : n == 1 ? name : color == nil ? "\(n) \(name)" : "\(n) × \(name)"
        }
        return groups.isEmpty ? "leer" : groups.joined(separator: ", ")
    }

    /// "r1 gn2", with "?" for pieces without a colour; "leer" if there is nothing
    private static func short(_ sight: Sight) -> String {
        let groups = (PieceColor.allCases.map { Optional($0) } + [nil]).compactMap { color -> String? in
            let n = sight.pieces.filter { $0.color == color }.count
            // gelb and gruen begin with the same letter
            return n == 0 ? nil : "\(color.map { $0 == .gruen ? "gn" : $0 == .gelb ? "ge" : String($0.rawValue.prefix(1)) } ?? "?")\(n)"
        }
        return groups.isEmpty ? "leer" : groups.joined(separator: " ")
    }
}

extension Value {
    static func item(_ i: Verdict.Item) -> Value {
        var d: [String: Value] = ["color": .text(i.color.rawValue), "x": .number(i.x, digits: 2), "y": .number(i.y, digits: 2), "hit": .flag(i.hit), "extra": .flag(i.extra)]
        if let distance = i.distance { d["distance"] = .number(distance, digits: 2) }
        d["moved"] = .flag(i.moved)
        if let trend = i.trend { d["trend"] = .text(trend.rawValue) }
        if let direction = i.direction { d["direction"] = .text(direction.rawValue) }
        return .group(d)
    }

    static func look(_ l: CameraLook) -> Value {
        ["exposureMs": .number(l.exposure * 1000, digits: 2), "iso": .number(l.iso, digits: 0), "balance": .list(l.balance.map { .number($0, digits: 2) }),
         "exposureHeld": .flag(l.exposureHeld), "balanceHeld": .flag(l.balanceHeld)]
    }
}

extension FieldKind {
    /// In the log and in sentences: paper is called what it is
    var name: String { self == .paper ? "Blatt" : "Feld" }
}
