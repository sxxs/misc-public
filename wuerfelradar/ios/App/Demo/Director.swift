import QuartzCore
import RadarGame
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
                await picture("01-blatt-suchen")
                if !stage.things.isEmpty { await stage.pass([]) }
                await tapCorners()
                guard await until(8, { model.corners.fit != nil }) else { continue }
                await rest(1.2)
                await picture("02-blatt-gefunden")
                await showMagnifier()
                guard model.corners.still == nil || Launch.manual else { await leave(.corners, 60); continue } // somebody is setting them by hand
                model.placeSheet()
                await leave(.corners, 3)
            case .empty:
                if !stage.things.isEmpty { await stage.pass([]) }
                await picture("03-blatt-leer")
                await leave(.empty, 8)
            case .colors:
                await rest(0.8)
                await picture("04-farben")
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
                await stage.pass(round.wrong)
                _ = await until(3) { model.sweep.on }
                await rest(0.7)
                await picture("10-messen")
                guard await until(8, { model.playing != nil }) else { continue }
                await heard(0.35)
                await picture("11-treffer")
                await heard(1.62)
                await picture("12-daneben")
                _ = await until(8) { model.playing == nil }
                if Launch.snapshots != nil {
                    model.showsDiagnosis = true
                    await rest(2.5)
                    await picture("13-diagnose")
                    model.showsDiagnosis = false
                    await rest(0.4)
                }
                await stage.pass(round.right)
                guard await until(8, { model.playing?.finale != nil }), let finale = model.playing?.finale else { continue }
                await heard(finale + 0.55)
                await picture("14-gewonnen")
                _ = await until(8) { model.playing == nil && !model.celebrating }
                await picture("15-naechste-runde")
                played += 1
                if played >= Launch.rounds { finish() }
            }
        }
    }

    // MARK: Waiting

    private func rest(_ seconds: Double) async { try? await Task.sleep(for: .seconds(seconds)) }

    private func until(_ seconds: Double, _ done: () -> Bool) async -> Bool {
        let end = CACurrentMediaTime() + seconds
        while !Task.isCancelled, CACurrentMediaTime() < end {
            if done() { return true }
            await rest(0.03)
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

    private func finish() {
        #if DEBUG
        if Launch.snapshots != nil { Snapshots.finish(won: true, model) }
        #endif
    }

    /// Four taps in a mixed order, a little beside the corners, before the app has found anything
    private func tapCorners() async {
        #if DEBUG
        guard Launch.manual, await until(4, { model.now.camera != nil }) else { return }
        for (i, p) in stage.corners.enumerated().map({ ($0.offset, $0.element) }).sorted(by: { $0.0 * 3 % 4 < $1.0 * 3 % 4 }) {
            model.touchCorner(Vec2(p.x + 25, p.y - 18), reach: 20)
            model.corners.drag(Vec2(p.x + (i == 1 ? 2 : -1), p.y + 1))
            model.corners.release()
            if model.corners.points.count == 2 { await picture("01b-von-hand") }
        }
        model.corners.turnSheet()
        await picture("01c-anders-herum")
        #endif
    }

    /// Takes hold of a corner, looks through the magnifier and goes back to the proposal
    private func showMagnifier() async {
        #if DEBUG
        guard Launch.snapshots != nil, !Launch.manual, let view = model.now.camera, let fit = model.corners.fit,
              let corner = CornerDesk.corners(SheetView(sheet: fit.sheet, camera: view))[3] else { return }
        model.touchCorner(corner, reach: 20)
        model.corners.drag(Vec2(corner.x + 9, corner.y + 7))
        await rest(0.4)
        await picture("02b-lupe")
        model.corners.release()
        model.searchSheet()
        _ = await until(8) { model.corners.fit != nil }
        #endif
    }
}
