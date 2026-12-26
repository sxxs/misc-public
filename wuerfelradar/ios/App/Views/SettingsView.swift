import RadarTypes
import SwiftUI

struct SettingsView: View {
    let model: AppModel
    @Bindable var preferences: Preferences
    @State private var used: Int?
    @State private var asksForReset = false
    /// Why the commands by voice cannot be switched on
    @State private var refusal: Listener.Refusal?
    @State private var asking = false
    @State private var voice: (name: String, simple: Bool)?
    @Environment(\.openURL) private var openURL
    @Environment(Listener.self) private var listener: Listener?

    init(model: AppModel) {
        self.model = model
        preferences = model.preferences
    }

    var body: some View {
        PageFrame(title: "Einstellungen", back: model.back) {
            VStack(alignment: .leading, spacing: 22) {
                VStack(alignment: .leading, spacing: 10) {
                    SettingText(title: "Genauigkeit", line: "So nah muss ein Teil an seinem Platz liegen."
                        + (preferences.accuracy == nil ? " Eigener Wert: \(german(preferences.settings.tolerance)) cm." : ""))
                    Choice(label: "Genauigkeit", options: Accuracy.allCases.map { .init(value: $0, name: $0.rawValue, detail: "\(short($0.tolerance)) cm") },
                           selection: preferences.accuracy) { preferences.accuracy = $0 }
                }
                VStack(alignment: .leading, spacing: 10) {
                    SettingText(title: "Wartezeit vor der Prüfung", line: "So lange muss auf dem Feld Ruhe sein."
                        + (preferences.patience == nil ? " Eigener Wert: \(german(preferences.settings.checkTime)) s." : ""))
                    Choice(label: "Wartezeit vor der Prüfung", options: Patience.allCases.map { .init(value: $0, name: $0.rawValue, detail: "\(short($0.time)) s") },
                           selection: preferences.patience) { preferences.patience = $0 }
                }
                VStack(alignment: .leading, spacing: 10) {
                    SettingText(title: "Anzahl Teile", line: preferences.pieces == .growing ? "Es beginnt mit zwei. Nach jeder gelösten Runde schlägt die App eins mehr vor, bis vier."
                        : "So viele schlägt die App für jedes Muster vor.")
                    Choice(label: "Anzahl Teile", options: PieceCount.allCases.map { .init(value: $0, name: $0.fixed.map(String.init) ?? "steigern") },
                           selection: preferences.pieces) { preferences.pieces = $0 }
                }
                VStack(alignment: .leading, spacing: 10) {
                    SettingText(title: "Hilfe", line: helpLine)
                    Choice(label: "Hilfe", options: [.init(value: Help.beeps, name: "nur Piepen"), .init(value: .trend, name: "wärmer/kälter"), .init(value: .direction, name: "Richtung")],
                           selection: preferences.help) { preferences.help = $0 }
                    if preferences.help == .direction, !preferences.speaks {
                        Text("Die Ansagen sind aus, darum hörst du die Richtung nicht.").font(.subheadline).foregroundStyle(Theme.amber)
                    }
                }
                Hairline()
                VStack(alignment: .leading, spacing: 10) {
                    SettingText(title: "Knöpfe", line: "Unten stört vielleicht das Glas, in dem das iPhone steht.")
                    Choice(label: "Knöpfe", options: [.init(value: true, name: "oben"), .init(value: false, name: "unten")],
                           selection: preferences.controlsOnTop) { preferences.controlsOnTop = $0 }
                }
                commands
                Hairline()
                VStack(alignment: .leading, spacing: 6) {
                    SettingText(title: "Lautstärke", line: "Gilt zusätzlich zur Lautstärke des iPhones. Der Stummschalter wirkt hier nicht.")
                    Slider(value: $preferences.volume, in: 0.1...1) { Text("Lautstärke") } minimumValueLabel: {
                        Image(systemName: "speaker.fill").accessibilityHidden(true)
                    } maximumValueLabel: {
                        Image(systemName: "speaker.wave.3.fill").accessibilityHidden(true)
                    } onEditingChanged: { if !$0 { model.noteVolume() } }
                    .frame(minHeight: 44)
                    .accessibilityValue("\(Int((preferences.volume * 100).rounded())) Prozent")
                    SampleButton(model: model)
                }
                SwitchRow(title: "Ansagen", line: "„Gemerkt: zwei rote“ und „Grün fehlt“." + voiceLine, isOn: $preferences.speaks)
                SwitchRow(title: "Suchstrahl", line: "Kreist über dem Feld, während die App misst.", isOn: $preferences.showsSweep)
                Hairline()
                SwitchRow(title: "Belichtung festhalten", line: "Sobald das leere Feld gelernt ist, ändert die Kamera Helligkeit und Farbton nicht mehr.", isOn: $preferences.holdsLook)
                SwitchRow(title: "Hand mit LiDAR erkennen", line: "Aus: Die App achtet nur auf die Hautfarbe.", isOn: $preferences.usesLidar)
                Hairline()
                SwitchRow(title: "Bilder mitschreiben", line: "Zu jedem Urteil kommt ein Bild ins Protokoll. Es bleibt auf dem iPhone, bis du es teilst."
                    + (used.map { $0 > 0 ? " Alle Protokolle belegen \(size($0))." : "" } ?? ""), isOn: $preferences.keepsPictures)
                VStack(spacing: 0) {
                    MenuRow("Feineinstellung", "Schwellen der Erkennung, zum Ausprobieren") { model.open(.tuning) }
                    MenuRow("Alles zurücksetzen") { asksForReset = true }
                        .confirmationDialog("Alle Einstellungen zurücksetzen?", isPresented: $asksForReset, titleVisibility: .visible) {
                            Button("Zurücksetzen", role: .destructive) { model.resetPreferences() }
                            Button("Abbrechen", role: .cancel) {}
                        } message: { Text("Protokolle und gelernte Farben bleiben.") }
                    Hairline()
                }
                Text("Würfelradar \(AppModel.version). Die App hat keinen Zugang zum Netz und sammelt nichts. Bilder und Protokolle bleiben auf dem iPhone, bis du sie teilst.")
                    .font(.footnote)
                    .foregroundStyle(Theme.paper.opacity(0.65))
            }
        }
        .task {
            if preferences.listens { refusal = Listener.refusal } // it may have been taken back in iOS
            voice = await Speaker.present()
        }
        .task { used = await Recorder.shared.sessions().map(\.bytes).reduce(0, +) }
    }

    private var helpLine: String {
        switch preferences.help {
        case .beeps: "Du hörst nur, wie weit ein Teil weg ist."
        case .trend: "Zwei Töne nach dem Piepen: Steigen sie, liegt das Teil näher als vorher. Fallen sie, liegt es weiter weg."
        case .direction: "Dazu sagt die App, wohin ein Teil muss, zum Beispiel „Grün: weiter nach links“. Links, rechts und vorn gelten von der Kante aus, an der beim Ausrichten „vorn“ stand."
        }
    }

    private var voiceLine: String {
        guard let voice else { return "" }
        return " Stimme: \(voice.name)." + (voice.simple ? " Bessere gibt es in den iOS-Einstellungen unter Bedienungshilfen zum Laden. Die App nimmt sie von selbst." : "")
    }

    @ViewBuilder private var commands: some View {
        VStack(alignment: .leading, spacing: 10) {
            SwitchRow(title: "Sprachbefehle", line: "Die App hört auf drei Rufe. Erkannt werden sie nur auf dem iPhone, der Ton wird nicht gespeichert.", isOn: Binding {
                preferences.listens
            } set: { on in
                refusal = nil
                listener?.forgetProblem()
                guard on else { return preferences.listens = false }
                guard !asking else { return }
                asking = true
                Task {
                    refusal = await Listener.ask()
                    preferences.listens = refusal == nil
                    asking = false
                }
            })
            .disabled(asking)
            VStack(alignment: .leading, spacing: 6) {
                call("Merken", "wenn das Muster liegt, statt zu tippen. Auch: „Merk dir das“")
                call("Noch mal", "spielt das letzte Urteil noch einmal")
                call("Neues Muster", "gibt die Runde auf. Sag es deutlich, mit einer kurzen Pause davor und danach")
                Text("Während die App piept oder spricht, hört sie nicht zu.").foregroundStyle(Theme.paper.opacity(0.68))
            }
            .font(.subheadline)
            .fixedSize(horizontal: false, vertical: true)
            if let refusal {
                Text(refusal.text).font(.subheadline).foregroundStyle(Theme.amber).fixedSize(horizontal: false, vertical: true)
                if refusal != .german { Button("Einstellungen öffnen") { openURL(URL(string: UIApplication.openSettingsURLString)!) }.buttonStyle(RoomButton()) }
            } else if preferences.listens, let problem = listener?.problem {
                Text("\(problem) Die App versucht es im Spiel wieder.").font(.subheadline).foregroundStyle(Theme.amber).fixedSize(horizontal: false, vertical: true)
            }
        }
    }

    private func call(_ words: String, _ what: String) -> some View {
        (Text("„\(words)“ ").fontWeight(.semibold) + Text(what).foregroundStyle(Theme.paper.opacity(0.68)))
    }

    private func short(_ x: Double) -> String { german(x, x == x.rounded() ? 0 : 1) }
}

/// "12,3 MB", never broken before the unit
func size(_ bytes: Int) -> String {
    bytes.formatted(.byteCount(style: .file).locale(Locale(identifier: "de_DE"))).replacingOccurrences(of: " ", with: "\u{00A0}")
}

struct TuningView: View {
    let model: AppModel

    var body: some View {
        PageFrame(title: "Feineinstellung", back: model.back) {
            VStack(alignment: .leading, spacing: 18) {
                Text("Nur zum Ausprobieren: Mit falschen Werten sieht die App nichts mehr oder zu viel. Die Regler gibt es auch in der Diagnose neben dem Bild.")
                    .foregroundStyle(Theme.paper.opacity(0.78))
                    .fixedSize(horizontal: false, vertical: true)
                TuningSliders(preferences: model.preferences)
            }
        }
    }
}

struct TuningSliders: View {
    let preferences: Preferences

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            ForEach(Knob.all) { knob in
                let value = preferences.settings[keyPath: knob.path], usual = RadarTypes.Settings()[keyPath: knob.path]
                VStack(alignment: .leading, spacing: 0) {
                    HStack(alignment: .firstTextBaseline) {
                        Text(knob.name)
                        Spacer()
                        if value != usual { Text("sonst \(german(usual, knob.digits))").foregroundStyle(Theme.amber) }
                        Text(german(value, knob.digits)).monospacedDigit()
                    }
                    .font(.subheadline)
                    .accessibilityHidden(true)
                    Slider(value: Binding(get: { value }, set: { preferences.settings[keyPath: knob.path] = rounded($0, knob.step) }), in: knob.range)
                        .frame(minHeight: 44)
                        .accessibilityLabel(knob.name)
                        .accessibilityValue(german(value, knob.digits))
                }
            }
            Button("Werte zurücksetzen") { preferences.settings = Knob.usual(preferences.settings) }
                .buttonStyle(RoomButton())
                .disabled(preferences.settings == Knob.usual(preferences.settings))
        }
    }

    /// Without the crumbs of binary fractions, so that 2.5 is the same as the choice "mittel"
    private func rounded(_ x: Double, _ step: Double) -> Double { ((x / step).rounded() * step * 1000).rounded() / 1000 }
}
