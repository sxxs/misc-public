import RadarGame
import RadarTypes
import RadarVision
import SwiftUI

/// Numbers, sliders and the log, beside the picture
struct DiagnosisView: View {
    @Bindable var model: AppModel
    /// Space at the sides, points
    var inset: CGFloat = 16
    @State private var shared: Shared?
    @State private var copied = false

    private struct Shared: Identifiable {
        let id = UUID()
        let items: [Any]
    }

    var body: some View {
        VStack(spacing: 0) {
            HStack {
                Text("Diagnose").font(.headline)
                Spacer()
                Button("Fertig") { model.showsDiagnosis = false }.buttonStyle(RoomButton())
            }
            .padding(.leading, inset)
            .padding(.trailing, max(8, inset))
            .padding(.vertical, 6)
            ScrollView {
                VStack(alignment: .leading, spacing: 22) {
                    readings
                    sliders
                    record
                }
                .padding(.vertical, 16)
                .padding(.horizontal, inset)
                .frame(maxWidth: .infinity, alignment: .leading)
            }
            .plainEdges()
        }
        .sheet(item: $shared) { ShareSheet(items: $0.items).presentationDetents([.medium, .large]) }
    }

    private var readings: some View {
        let t = model.telemetry
        return VStack(alignment: .leading, spacing: 5) {
            row("Lage", tracking(t.tracking))
            if let view = t.view {
                row("Kamera", "\(german(view.cameraOnSheet.z)) cm hoch, Blick \(german(view.angle, 0))° steil")
                row("Blatt", "\(german(view.sheet.size.width)) × \(german(view.sheet.size.depth)) cm, \(view.wholeSheetVisible ? "ganz im Bild" : "ragt aus dem Bild")")
            } else {
                row("Blatt", "noch nicht gesetzt")
            }
            row("Bewegung", "\(german(t.motion, 2)) % des Blatts\(t.measuring ? ", messe" : "")")
            row("LiDAR", t.hasDepth ? (t.live?.raised == true ? "Hand über dem Blatt" : "keine Hand") : "nicht vorhanden")
            row("Rechenzeit", "\(Int((t.cost * 1000).rounded())) ms je Bild")
            row("Runde", "\(t.round), Prüfung \(t.checks)")
            row("Ton", model.sound.state)
            if let live = t.live {
                if live.pieces.isEmpty { row("Teile", "keine") }
                ForEach(Array(live.pieces.enumerated()), id: \.offset) { _, p in row(p.color.map { ColorInfo.of($0).name } ?? "Farbe?", describe(p)) }
                ForEach(Array(live.odd.enumerated()), id: \.offset) { _, p in row("kein Teil", describe(p)) }
            }
            ForEach(model.source?.facts ?? [], id: \.self) { fact in
                Text(fact).font(.footnote).foregroundStyle(Theme.paper.opacity(0.7)).fixedSize(horizontal: false, vertical: true)
            }
        }
    }

    private func describe(_ p: Piece) -> String {
        "\(german(p.x)) | \(german(p.y)) cm, \(german(p.width)) × \(german(p.height)), \(german(p.hue.rounded().truncatingRemainder(dividingBy: 360), 0))° / \(german(p.saturation, 2))"
            + (p.measuredHeight.map { ", LiDAR \(german($0)) cm" } ?? "") + (p.covered ? ", verdeckt" : "")
    }

    private func tracking(_ t: Tracking) -> String {
        switch t {
        case .normal: "sicher"
        case .limited(let why), .unavailable(let why): why
        }
    }

    private func row(_ name: String, _ value: String) -> some View {
        HStack(alignment: .firstTextBaseline, spacing: 10) {
            Text(name).foregroundStyle(Theme.paper.opacity(0.65)).frame(width: 92, alignment: .leading)
            Text(value).monospacedDigit().fixedSize(horizontal: false, vertical: true)
        }
        .font(.footnote)
        .accessibilityElement(children: .combine)
    }

    private var sliders: some View {
        VStack(alignment: .leading, spacing: 14) {
            ForEach(Knob.all) { knob in
                let value = model.settings[keyPath: knob.path]
                VStack(alignment: .leading, spacing: 0) {
                    HStack {
                        Text(knob.name)
                        Spacer()
                        Text(german(value, knob.digits)).monospacedDigit()
                    }
                    .font(.subheadline)
                    .accessibilityHidden(true)
                    Slider(value: Binding(get: { value }, set: { model.settings[keyPath: knob.path] = ($0 / knob.step).rounded() * knob.step }), in: knob.range)
                        .frame(minHeight: 44)
                        .accessibilityLabel(knob.name)
                        .accessibilityValue(german(value, knob.digits))
                }
            }
            Button("Werte zurücksetzen") { model.settings = Settings() }.buttonStyle(RoomButton()).disabled(model.settings == Settings())
        }
    }

    private var record: some View {
        VStack(alignment: .leading, spacing: 12) {
            Rows {
                Button("Bild speichern") {
                    Task { if let url = await model.photo() { shared = Shared(items: [url]) } }
                }
                Button(copied ? "Kopiert" : "Protokoll kopieren") {
                    UIPasteboard.general.string = model.report
                    copied = true
                    Task { try? await Task.sleep(for: .seconds(2)); copied = false }
                }
                Button("Protokoll teilen") { shared = Shared(items: [model.report]) }
            }
            .buttonStyle(RoomButton())
            Text(model.log.suffix(60).reversed().joined(separator: "\n"))
                .font(.caption.monospaced())
                .foregroundStyle(Theme.paper.opacity(0.8))
                .textSelection(.enabled)
        }
    }
}

private struct ShareSheet: UIViewControllerRepresentable {
    let items: [Any]

    func makeUIViewController(context: Context) -> UIActivityViewController {
        let sheet = UIActivityViewController(activityItems: items, applicationActivities: nil)
        // Saving to the photo library would need a permission, and iOS ends an app that has not asked for it
        sheet.excludedActivityTypes = [.saveToCameraRoll, .assignToContact]
        return sheet
    }

    func updateUIViewController(_ sheet: UIActivityViewController, context: Context) {}
}
