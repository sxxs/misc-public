import RadarGame
import RadarLog
import RadarTypes
import RadarVision
import SwiftUI

/// Numbers, sliders and what is being written down, beside the picture
struct DiagnosisView: View {
    let model: AppModel
    /// Space at the sides, points
    var inset: CGFloat = 16
    @State private var shared: Shared?
    @State private var part = Part.readings
    @State private var entries: [Entry] = []

    private enum Part: String, CaseIterable { case readings = "Werte", sliders = "Regler", course = "Verlauf" }

    var body: some View {
        VStack(spacing: 0) {
            HStack {
                Text("Diagnose").font(.headline)
                Spacer()
                Button("Fertig") { model.showsDiagnosis = false }.buttonStyle(RoomButton())
            }
            .padding(.leading, inset)
            .padding(.trailing, inset)
            .padding(.vertical, 6)
            ScrollView {
                VStack(alignment: .leading, spacing: 22) {
                    Choice(label: "Was gezeigt wird", options: Part.allCases.map { .init(value: $0, name: $0.rawValue) }, selection: part) { part = $0 }
                    switch part {
                    case .readings:
                        readings
                        Rows {
                            Button("Problem melden") { model.open(.report) }
                            Button("Bild teilen") { Task { if let url = await model.photo() { shared = Shared(items: [url]) } } }
                        }
                        .buttonStyle(RoomButton())
                    case .sliders: TuningSliders(preferences: model.preferences)
                    case .course: CourseList(entries: entries, filter: .course, newestFirst: true).task { await follow() }
                    }
                }
                .padding(.vertical, 16)
                .padding(.horizontal, inset)
                .frame(maxWidth: .infinity, alignment: .leading)
            }
            .plainEdges()
        }
        .sharing($shared)
    }

    private var readings: some View {
        let t = model.telemetry
        return VStack(alignment: .leading, spacing: 5) {
            row("Lage", tracking(t.tracking))
            if let view = t.view, let field = t.field {
                row("Kamera", "\(german(view.cameraOnSheet.z)) cm hoch, Blick \(german(view.angle, 0))° steil")
                row("Feld", "\(field.kind == .paper ? "Papier" : "Hütchen"), \(german(view.sheet.size.width)) × \(german(view.sheet.size.depth)) cm, \(view.sees(field, rim: 0) ? "ganz im Bild" : "ragt aus dem Bild")")
            } else {
                row("Feld", "noch nicht gesetzt")
            }
            row("Bewegung", "\(german(t.motion, 2)) % des Felds\(t.measuring ? ", messe" : "")")
            row("LiDAR", t.hasDepth ? (t.live?.raised == true ? "Hand über dem Feld" : "keine Hand") : model.preferences.usesLidar ? "keine Tiefe in diesem Bild" : "in den Einstellungen aus")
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

    /// The running session, as long as somebody looks at it
    private func follow() async {
        guard let running = await Recorder.shared.sessions().first(where: \.running) else { return }
        while !Task.isCancelled {
            entries = await Recorder.shared.entries(of: running).suffix(300)
            try? await Task.sleep(for: .seconds(1))
        }
    }
}
