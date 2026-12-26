import RadarTypes
import SwiftUI

struct SettingsView: View {
    let model: AppModel
    @Bindable var preferences: Preferences
    @State private var used: Int?
    @State private var asksForReset = false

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
                    SettingText(title: "Wartezeit vor der Prüfung", line: "So lange muss das Blatt ruhig liegen."
                        + (preferences.patience == nil ? " Eigener Wert: \(german(preferences.settings.checkTime)) s." : ""))
                    Choice(label: "Wartezeit vor der Prüfung", options: Patience.allCases.map { .init(value: $0, name: $0.rawValue, detail: "\(short($0.time)) s") },
                           selection: preferences.patience) { preferences.patience = $0 }
                }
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
                SwitchRow(title: "Ansagen", line: "„Gemerkt: zwei rote“ und „Grün fehlt“", isOn: $preferences.speaks)
                SwitchRow(title: "Suchstrahl", line: "Kreist über dem Blatt, während die App misst.", isOn: $preferences.showsSweep)
                Hairline()
                SwitchRow(title: "Belichtung festhalten", line: "Nach dem Lernen der Farben ändert die Kamera Helligkeit und Farbton nicht mehr.", isOn: $preferences.holdsLook)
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
        .task { used = await Recorder.shared.sessions().map(\.bytes).reduce(0, +) }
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
