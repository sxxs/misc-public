import QuartzCore
import RadarGame
import RadarLog
import RadarScene
import RadarTypes
import RadarVision

/// Plays rounds by itself. It only looks at the phase of the game, so it finds its way again when somebody presses a button.
@MainActor
struct Director {
    let model: AppModel
    let stage: DemoFrameSource

    private struct Round { var pattern, wrong, right: [Thing] }

    private static let colors: [Thing] = [.die(.rot, 5, 6, turn: 0.3), .die(.gelb, 12, 13), .pawn(.gruen, 18.5, 7), .pawn(.blau, 24.5, 14)]
    private static let rounds = [
        Round(pattern: [.die(.rot, 7, 6, turn: 0.4), .pawn(.blau, 14, 15), .die(.gelb, 23, 8, turn: 0.2)],
              wrong: [.die(.rot, 7.6, 6.5), .pawn(.blau, 14.6, 5.5), .die(.gelb, 22.5, 13.8, turn: 0.7)],
              right: [.die(.rot, 7.6, 6.5), .pawn(.blau, 13.5, 14), .die(.gelb, 23.4, 9)]),
        Round(pattern: [.pawn(.gruen, 6, 13), .die(.gruen, 21, 6, turn: 0.5), .die(.rot, 13, 8)],
              wrong: [.pawn(.gruen, 6.5, 12.4), .die(.gruen, 21.4, 6.6), .die(.rot, 25, 14, turn: 0.6)],
              right: [.pawn(.gruen, 6.5, 12.4), .die(.gruen, 21.4, 6.6), .die(.rot, 12.4, 8.8, turn: 0.6)]),
    ]

    func run() async {
        var played = 0
        while !Task.isCancelled {
            let round = Self.rounds[played % Self.rounds.count]
            switch model.phase {
            case .corners:
                _ = await until(4) { model.now.camera != nil }
                await picture("01-suchen")
                if !stage.things.isEmpty { await stage.pass([]) }
                await tapCorners()
                guard await until(8, { model.corners.field != nil }) else { continue }
                await rest(1.2)
                await picture("02-gefunden")
                await wrongPlane()
                await tooTight()
                await turnRound()
                await switchKind()
                await showMagnifier()
                guard model.corners.still == nil || Launch.manual else { await leave(.corners, 60); continue } // somebody is setting them by hand
                await forgetPiece()
                model.placeSheet()
                await leave(.corners, 3)
            case .empty:
                await seePiece()
                if !stage.things.isEmpty { await stage.pass([]) }
                await picture("03-leer")
                await leave(.empty, 8)
            case .colors:
                await rest(0.8)
                await picture("04-farben")
                await getStuck()
                await stage.pass(Self.colors)
                await leave(.colors, 8)
                await rest(0.55)
                await picture("05-farben-gelernt")
            case .pattern:
                _ = await until(10) { model.playing == nil && !model.celebrating && model.marks == nil }
                await rest(0.8)
                await stage.pass(round.pattern)
                await rest(1)
                await picture("06-muster")
                guard model.phase == .pattern, await until(3, { model.canTap }) else { continue }
                model.tap()
                await leave(.pattern, 8)
            case .clearing:
                await rest(0.8)
                await picture("07-gemerkt")
                await rest(2.2)
                await picture("08-abraeumen")
                await stage.pass([])
                await leave(.clearing, 8)
            case .rebuild:
                await rest(0.8)
                await picture("09-nachbauen")
                await openMenu()
                await sleepInMenu()
                await stage.pass(round.wrong)
                _ = await until(3) { model.sweep.on }
                await rest(0.7)
                await picture("10-messen")
                guard await until(8, { model.playing != nil }) else { continue }
                await heard(0.35)
                await picture("11-treffer")
                await cutOff()
                await heard(1.62)
                await picture("12-daneben")
                _ = await until(8) { model.playing == nil }
                await changeAccuracy()
                await onceMore()
                if Launch.snapshots != nil {
                    model.showsDiagnosis = true
                    await rest(2.5)
                    await picture("13-diagnose")
                    model.showsDiagnosis = false
                    await rest(0.4)
                    if model.preferences.kind == .paper { await setSheetAnew(round.right) } else { await disturb(round.wrong) }
                }
                await stage.pass(round.right)
                guard await until(8, { model.playing?.finale != nil }), let finale = model.playing?.finale else { continue }
                await heard(finale + 0.55)
                await picture("14-gewonnen")
                _ = await until(8) { model.playing == nil && !model.celebrating }
                await picture("15-naechste-runde")
                played += 1
                if played >= Launch.rounds { await finish() }
            }
        }
    }

    // MARK: Waiting

    private func rest(_ seconds: Double) async {
        try? await Task.sleep(for: .seconds(seconds))
        while !Task.isCancelled, model.paused { try? await Task.sleep(for: .seconds(0.1)) } // somebody has opened the menu
    }

    private func until(_ seconds: Double, _ done: () -> Bool) async -> Bool {
        var left = seconds
        while !Task.isCancelled, left > 0 {
            if done() { return true }
            let before = CACurrentMediaTime()
            try? await Task.sleep(for: .seconds(0.03))
            if model.paused { await rest(0) } else { left -= CACurrentMediaTime() - before }
        }
        return false
    }

    private func leave(_ phase: Phase, _ seconds: Double) async { _ = await until(seconds) { model.phase != phase } }
    private func heard(_ t: Double) async { _ = await until(6) { (model.sound.elapsed ?? 0) >= t } }

    // MARK: Pictures for looking at the app without a phone

    private func picture(_ name: String) async {
        #if DEBUG
        if let folder = Launch.snapshots { await Snapshots.take(name, folder) }
        #endif
    }

    private func finish() async {
        #if DEBUG
        guard Launch.snapshots != nil else { return }
        let sessions = await Recorder.shared.sessions()
        await page("40-protokolle", .sessions)
        if let session = sessions.first(where: \.running) { await page("41-verlauf", .course(session)) }
        guard problems.isEmpty else {
            print("PROBLEM: \(problems.joined(separator: ", "))")
            return await Snapshots.finish(won: false, model)
        }
        await Snapshots.finish(won: true, model)
        #endif
    }

    // MARK: Menus, only for the pictures

    #if DEBUG
    private var problems: [String] { Self.failed }
    private static var failed: [String] = []
    private func expect(_ what: String, _ good: Bool) { if !good { Self.failed.append(what) } }

    /// Not `rest`: that would wait for the end of the pause
    private static func moment(_ seconds: Double) async { try? await Task.sleep(for: .seconds(seconds)) }

    private func page(_ name: String, _ page: AppModel.Page, longer: Bool = false) async { await Self.page(model, name, page, longer: longer) }

    private static func page(_ model: AppModel, _ name: String, _ page: AppModel.Page, longer: Bool = false) async {
        guard let folder = Launch.snapshots else { return }
        model.open(page)
        await moment(0.7)
        await Snapshots.take(name, folder)
        if longer {
            Snapshots.scrollDown()
            await moment(0.2)
            await Snapshots.take(name + "-unten", folder)
        }
        model.back()
        await moment(0.3)
    }

    /// Everything that can be reached from the start
    static func tour(_ model: AppModel) async {
        guard let folder = Launch.snapshots else { return }
        model.open(.howTo(first: false))
        for i in 0..<5 {
            Snapshots.round.story = i
            await moment(0.5)
            await Snapshots.take("20-so-gehts-\(i + 1)", folder)
        }
        Snapshots.round.story = 0
        model.back()
        await moment(0.3)
        model.open(.howTo(first: true))
        await moment(0.6)
        await Snapshots.take("20-vor-dem-ersten-spiel", folder)
        model.close() // back() would start a real game
        await moment(0.3)
        await page(model, "24-protokolle-vom-start", .sessions)
        await page(model, "21-einstellungen", .settings, longer: true)
        model.preferences.settings.tolerance = 3.5
        await page(model, "22-feineinstellung", .tuning)
        await page(model, "23-eigener-wert", .settings)
        model.preferences.reset()
        if Launch.paper { model.preferences.kind = .paper }
    }
    #endif

    private func openMenu() async {
        #if DEBUG
        guard let folder = Launch.snapshots else { return }
        model.openMenu()
        await Self.moment(0.6)
        await Snapshots.take("30-pause", folder)
        expect("Pause hält das Spiel an", model.paused)
        model.open(.report)
        await Self.moment(0.7)
        await Snapshots.take("31-problem-melden", folder)
        model.back()
        await Self.moment(0.3)
        // Pictures are switched off, but the one of a report is asked for
        model.preferences.keepsPictures = false
        model.open(.report)
        await Self.moment(0.7)
        await Snapshots.take("31a-bild-mitgeben", folder)
        Snapshots.round.reported = true
        await Self.moment(0.6)
        await Snapshots.take("31b-gemerkt", folder)
        expect("das Bild zur Meldung ist da", model.reported == .all)
        for _ in 0..<30 where model.paused { await Self.moment(0.1) }
        Snapshots.round.reported = false
        model.preferences.keepsPictures = true
        expect("nach dem Melden geht es weiter", !model.paused)
        model.closeMenu()
        await Self.moment(0.3)
        #endif
    }

    /// One piece is missing. Nothing but the sentence on the screen says so, and the log has to hold a picture of it.
    private func getStuck() async {
        #if DEBUG
        guard Launch.snapshots != nil else { return }
        await stage.pass(Array(Self.colors.dropLast()))
        await rest(1.6)
        await picture("04b-teil-fehlt")
        await rest(9)
        let texts = await course().map(\.text)
        expect("der Grund steht im Protokoll", texts.contains("Ich sehe drei von vier Teilen."))
        expect("ein Bild vom Festhängen", texts.contains { $0.hasPrefix("Moment") && $0.hasSuffix("Farben nicht gelernt") })
        #endif
    }

    #if DEBUG
    private func course() async -> [Entry] {
        guard let session = await Recorder.shared.sessions().first(where: \.running) else { return [] }
        return await Recorder.shared.entries(of: session)
    }
    #endif

    /// The copy lies there and has been judged. With another accuracy it has to be judged again, without the old verdict.
    private func changeAccuracy() async {
        #if DEBUG
        guard Launch.snapshots != nil, model.phase == .rebuild else { return }
        let checks = model.now.checks
        model.openMenu()
        await Self.moment(0.4)
        model.preferences.accuracy = model.preferences.accuracy == .mittel ? .leicht : .mittel
        model.closeMenu()
        await Self.moment(0.3)
        expect("das alte Urteil bleibt still", model.playing == nil)
        expect("eine andere Genauigkeit wird geprüft", await until(5) { model.now.checks == checks + 1 })
        _ = await until(8) { model.playing == nil }
        #endif
    }

    /// The menu cuts a judgement off. It has to start anew afterwards.
    private func cutOff() async {
        #if DEBUG
        guard Launch.snapshots != nil else { return }
        model.openMenu()
        await Self.moment(0.4)
        expect("im Menü ist es still", model.sound.elapsed == nil && model.playing == nil)
        model.report("Ort falsch", "Probe aus der Demo")
        model.closeMenu()
        await Self.moment(0.1)
        expect("das Urteil kommt noch einmal", model.playing != nil && (model.sound.elapsed ?? 9) < 0.5)
        await heard(0.6)
        model.openMenu()
        await Self.moment(0.4)
        model.closeMenu(goesOn: true) { model.showsDiagnosis = true }
        await Self.moment(0.1)
        expect("auch vor der Diagnose", model.playing != nil && (model.sound.elapsed ?? 9) < 0.5)
        model.showsDiagnosis = false
        #endif
    }

    /// "Noch mal": the same judgement from its beginning
    private func onceMore() async {
        #if DEBUG
        guard Launch.snapshots != nil, model.phase == .rebuild else { return }
        let checks = model.now.checks
        expect("Noch mal ist möglich", await until(3) { model.canRepeat })
        model.tap()
        expect("das Urteil klingt noch einmal", await until(2) { model.playing != nil })
        expect("ohne neue Prüfung", model.now.checks == checks)
        _ = await until(8) { model.playing == nil }
        #endif
    }

    /// Everything that can go wrong on the bare table without the player being to blame. The round has to survive all of it.
    private func disturb(_ copy: [Thing]) async {
        #if DEBUG
        let round = model.now.round, checks = model.now.checks, place = model.now.field?.sheet.origin
        // The reflection of the window wanders
        await stage.moveLight()
        await rest(3)
        await picture("32-spiegelung")
        // ARKit loses its place a little: the marks say so, and nobody has to do anything
        stage.push = Vec2(stage.push.x + 0.8, stage.push.y + 1.9)
        await stage.pass(copy)
        expect("das Feld wird still nachgeführt", await until(8) { place != nil && model.now.field?.sheet.origin != place })
        await rest(1)
        await picture("32b-nachgefuehrt")
        // Somebody knocks a mark over
        stage.fallen = 3
        await stage.pass(copy)
        await rest(5)
        await picture("32c-huetchen-umgefallen")
        expect("ein umgefallenes Hütchen stört nicht", !model.asksForSheet && model.phase == .rebuild && model.now.round == round)
        expect("und zählt nicht als Teil", model.now.live?.pieces.count == copy.count)
        expect("kein neues Urteil über dieselbe Kopie", model.now.checks <= checks + 1)
        stage.fallen = nil
        await stage.show(copy)

        model.searchSheet()
        await rest(0.4)
        await picture("33-neu-ausrichten")
        expect("die Hütchen werden trotz der Teile gefunden", await until(8) { model.corners.field != nil })
        expect("das Muster wartet", model.keepsPattern && model.corners.kept?.lost == false && !model.corners.losesPattern)
        await stage.loseWorld()
        expect("auch nach einem Neubeginn von ARKit", await until(8) { model.corners.field != nil })
        await rest(0.5)
        await picture("33b-ausgerichtet")
        expect("die Farben sagen, wo vorn ist", !model.corners.asksForFront && !model.corners.losesPattern && model.corners.kept?.lost == true)
        model.placeSheet()
        await rest(0.5)
        await picture("34-runde-geht-weiter")
        expect("die Runde geht weiter", model.phase == .rebuild && model.now.round == round && model.now.pattern != nil)
        #endif
    }

    /// Marks instead of paper or the other way round, and back
    private func switchKind() async {
        #if DEBUG
        guard Launch.snapshots != nil, !Launch.manual else { return }
        let kind = model.preferences.kind, other: FieldKind = kind == .table ? .paper : .table
        for next in [other, kind] {
            model.choose(next)
            await rest(0.3) // the other table has to be drawn first
            expect("die Ecken werden auch mit \(next == .table ? "Hütchen" : "Papier") gefunden", await until(8) { model.corners.field?.kind == next })
            if next == other { await picture("02d-umgeschaltet") }
        }
        // Everything set back in the menu while the search is for paper
        model.choose(.paper)
        _ = await until(8) { model.corners.field?.kind == .paper }
        model.openMenu()
        await Self.moment(0.3)
        model.resetPreferences()
        model.closeMenu()
        expect("nach dem Zurücksetzen werden Hütchen gesucht", await until(8) { model.corners.field?.kind == .table && model.corners.kind == model.preferences.kind })
        model.choose(kind)
        expect("und die Wahl gilt wieder", await until(8) { model.corners.field?.kind == kind })
        #endif
    }

    /// The table is measured too high at first, as with the lid of a box beside the field, and right a moment later.
    /// Nothing moves in the picture, but the field has another size: found by the app and set by hand.
    private func wrongPlane() async {
        #if DEBUG
        guard Launch.snapshots != nil, !Launch.manual else { return }
        func right() -> Bool {
            let size = model.corners.field?.sheet.size, wide = max(size?.width ?? 0, size?.depth ?? 0)
            return abs(wide - (model.preferences.kind == .paper ? 27.5 : 28.5)) < 1
        }
        for byHand in [false, true] {
            stage.lift = 3
            model.searchSheet()
            expect("ein Feld auf der falschen Ebene", await until(8) { model.corners.field != nil && !right() })
            if byHand, let camera = model.now.camera, let field = model.corners.field, let corner = CornerDesk.corners(field, camera)[3] {
                model.touchCorner(corner, reach: 20)
                model.corners.release()
                expect("das Bild steht", model.corners.still != nil && !right())
            }
            stage.lift = 0
            expect("die Größe stimmt \(byHand ? "auch von Hand" : "von selbst"), sobald die Tischfläche stimmt", await until(4) { right() })
        }
        model.searchSheet()
        _ = await until(8) { model.corners.field != nil }
        #endif
    }

    /// Four marks that are no field: the reason has to be said at once, not that they cannot be found
    private func tooTight() async {
        #if DEBUG
        guard Launch.snapshots != nil, !Launch.manual, model.preferences.kind == .table else { return }
        stage.tight = true
        await stage.show([])
        model.searchSheet()
        expect("zu enge Hütchen werden erklärt", await until(4) { model.corners.obstacle == .tooSmall && model.corners.hint.contains("zu eng") })
        await rest(0.3)
        await picture("02e-zu-eng")
        stage.tight = false
        await stage.show([])
        expect("weiter auseinander geht es", await until(8) { model.corners.field?.learned != nil && model.corners.obstacle == nil })
        #endif
    }

    /// A call or the home screen while the menu is open. Afterwards there has to be sound, otherwise nobody listens either.
    private func sleepInMenu() async {
        #if DEBUG
        guard Launch.snapshots != nil else { return }
        model.openMenu()
        await Self.moment(0.3)
        model.background()
        await Self.moment(0.3)
        expect("im Hintergrund ruht der Ton", !model.sound.isAwake)
        model.foreground()
        await Self.moment(0.2)
        model.closeMenu()
        await Self.moment(0.3)
        expect("nach dem Menü ist der Ton wieder da", model.sound.isAwake)
        #endif
    }

    /// The front edge goes once round the field
    private func turnRound() async {
        #if DEBUG
        guard Launch.snapshots != nil, let before = model.corners.field else { return }
        model.corners.turnFront()
        await picture("02c-andere-kante")
        expect("die nächste Kante ist vorn", model.corners.field?.sheet.right == before.turned(1).sheet.right)
        for _ in 0..<3 { model.corners.turnFront() }
        #endif
    }

    /// Something still lies between the marks when the corners are confirmed
    private func forgetPiece() async {
        #if DEBUG
        guard Launch.snapshots != nil, model.preferences.kind == .table else { return }
        await stage.pass([.die(.rot, 14, 10)])
        _ = await until(8) { model.corners.field?.learned != nil }
        #endif
    }

    /// It must not be learned as a part of the table
    private func seePiece() async {
        #if DEBUG
        guard Launch.snapshots != nil, model.preferences.kind == .table, !stage.things.isEmpty else { return }
        expect("ein vergessenes Teil fällt auf", await until(5) { model.asksIfEmpty && model.hint.contains("Ist leer") })
        await rest(0.5)
        await picture("03b-nicht-leer")
        expect("und wird nicht gelernt", model.phase == .empty)
        #endif
    }

    /// The hand that corrects the copy pushes the sheet. The app has to notice it, and the round has to survive.
    private func setSheetAnew(_ copy: [Thing]) async {
        #if DEBUG
        let round = model.now.round
        stage.push = Vec2(stage.push.x + 0.6, stage.push.y + 2.4) // farther to the side it would leave the narrow picture
        await stage.pass(copy)
        expect("das verrutschte Blatt fällt auf", await until(9) { model.asksForSheet })
        await picture("32-verrutscht")
        model.searchSheet()
        await rest(0.5)
        await picture("33-neu-ausrichten")
        await stage.pass([]) // the demo finds only empty sheets
        _ = await until(8) { model.corners.field != nil }
        await rest(0.3)
        await picture("33b-ausgerichtet")
        expect("das Muster wartet", model.keepsPattern && model.corners.kept?.lost == false && !model.corners.asksForFront)
        // ARKit begins anew before the corners are confirmed: nothing tells any more where the front edge was
        await stage.loseWorld()
        _ = await until(8) { model.corners.field != nil }
        await rest(0.3)
        expect("nach der Kante vorn wird gefragt", model.corners.asksForFront && model.corners.kept?.lost == true)
        let before = model.corners.field
        model.corners.turnFront()
        await picture("33c-andere-kante")
        expect("die Kante gegenüber ist vorn", model.corners.field?.sheet.right == before?.turned(2).sheet.right)
        model.corners.turnFront() // it was right
        model.placeSheet()
        await rest(0.5)
        await picture("34-runde-geht-weiter")
        expect("die Runde geht weiter", model.phase == .rebuild && model.now.round == round && model.now.pattern != nil)
        #endif
    }

    /// Four taps in a mixed order, a little beside the corners, before the app has found anything
    private func tapCorners() async {
        #if DEBUG
        guard Launch.manual, await until(4, { model.now.camera != nil }) else { return }
        // The search would be faster than any finger
        model.corners.waits = true
        model.searchSheet()
        defer { model.corners.waits = false }
        await rest(0.4)
        for (i, p) in stage.corners.enumerated().map({ ($0.offset, $0.element) }).sorted(by: { $0.0 * 3 % 4 < $1.0 * 3 % 4 }) {
            model.touchCorner(Vec2(p.x + 25, p.y - 18), reach: 20)
            model.corners.drag(Vec2(p.x + (i == 1 ? 2 : -1), p.y + 1))
            model.corners.release()
            if model.corners.points.count == 2 { await picture("01b-von-hand") }
        }
        _ = await until(2) { model.corners.field != nil }
        await picture("01c-gesetzt")
        expect("die Ecken sind von Hand gesetzt", model.corners.still != nil && model.corners.field != nil)
        expect("auch von Hand gesetzte Ecken kennen ihre Farben", model.preferences.kind == .paper || model.corners.field?.learned != nil)
        #endif
    }

    /// Takes hold of a corner, looks through the magnifier and goes back to the proposal
    private func showMagnifier() async {
        #if DEBUG
        guard Launch.snapshots != nil, !Launch.manual, let camera = model.now.camera, let field = model.corners.field,
              let corner = CornerDesk.corners(field, camera)[3] else { return }
        model.touchCorner(corner, reach: 20)
        model.corners.drag(Vec2(corner.x + 9, corner.y + 7))
        await rest(0.4)
        await picture("02b-lupe")
        model.corners.release()
        model.searchSheet()
        _ = await until(8) { model.corners.field != nil }
        #endif
    }
}
