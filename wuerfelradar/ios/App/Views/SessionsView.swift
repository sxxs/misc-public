import RadarLog
import SwiftUI

/// What the app has written down, newest first
struct SessionsView: View {
    let model: AppModel
    @State private var sessions: [SessionInfo]?
    @State private var rounds: [String: Int] = [:]
    @State private var shared: Shared?
    @State private var packing = false
    @State private var failed = false
    @State private var asksForDeletion = false

    var body: some View {
        PageFrame(title: "Protokolle", back: model.back) {
            VStack(alignment: .leading, spacing: 16) {
                Text("Jedes Spiel schreibt mit, was die App gesehen und entschieden hat. Das hilft, wenn du einen Fehler meldest.")
                    .foregroundStyle(Theme.paper.opacity(0.78))
                    .fixedSize(horizontal: false, vertical: true)
                if let sessions, sessions.isEmpty {
                    Text("Noch keines da. Das erste entsteht beim Spielen.").font(.headline)
                } else if let sessions {
                    Rows {
                        Button(packing ? "Packe …" : "Alle teilen") { share(sessions) }.disabled(packing)
                        Button("Alle löschen") { asksForDeletion = true }
                    }
                    .buttonStyle(RoomButton())
                    .confirmationDialog("Alle Protokolle löschen?", isPresented: $asksForDeletion, titleVisibility: .visible) {
                        Button("\(sessions.count == 1 ? "Ein Protokoll" : "\(sessions.count) Protokolle") löschen", role: .destructive) {
                            Task { await Recorder.shared.delete(sessions); await load() }
                        }
                        Button("Abbrechen", role: .cancel) {}
                    } message: { Text("Auch die Bilder darin sind dann weg.") }
                    if failed { PackingFailed(many: sessions.count > 1) }
                    LazyVStack(spacing: 0) {
                        ForEach(sessions) { session in row(session) }
                        Hairline()
                    }
                }
            }
        }
        .sharing($shared)
        .task { await load() }
    }

    private func row(_ session: SessionInfo) -> some View {
        Button { model.open(.course(session)) } label: {
            VStack(alignment: .leading, spacing: 2) {
                HStack(alignment: .firstTextBaseline, spacing: 10) {
                    Text(SessionText.begun(session)).font(.headline)
                    if session.running { Text("läuft").font(.subheadline).foregroundStyle(Theme.glow) }
                    if session.demo { Text("Demo").font(.subheadline).foregroundStyle(Theme.paper.opacity(0.65)) }
                }
                Text(SessionText.facts(session, rounds: rounds[session.id])).font(.subheadline).foregroundStyle(Theme.paper.opacity(0.68))
                if !session.endedProperly { Text("unerwartet beendet").font(.subheadline).foregroundStyle(Theme.amber) }
            }
            .multilineTextAlignment(.leading)
            .padding(.vertical, 11)
            .frame(maxWidth: .infinity, minHeight: 54, alignment: .leading)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .overlay(alignment: .top) { Hairline() }
        .accessibilityElement(children: .combine)
        .accessibilityAddTraits(.isButton)
    }

    private func load() async {
        let all = await Recorder.shared.sessions()
        sessions = all
        for session in all where !Task.isCancelled { rounds[session.id] = SessionText.rounds(await Recorder.shared.entries(of: session)) }
    }

    private func share(_ sessions: [SessionInfo]) {
        packing = true
        failed = false
        Task {
            if let url = await Recorder.shared.archive(sessions) { shared = Shared(items: [url]) } else { failed = true }
            packing = false
        }
    }
}

private struct PackingFailed: View {
    let many: Bool

    var body: some View {
        Text("Das Packen ging nicht. Vielleicht ist der Speicher voll.\(many ? " Teile ein einzelnes Protokoll." : "")")
            .foregroundStyle(Theme.amber)
            .fixedSize(horizontal: false, vertical: true)
            .task { AccessibilityNotification.Announcement("Das Packen ging nicht").post() }
    }
}

@MainActor
enum SessionText {
    private static let date: DateFormatter = {
        let f = DateFormatter()
        f.locale = Locale(identifier: "de_DE")
        f.dateStyle = .medium
        f.timeStyle = .short
        f.doesRelativeDateFormatting = true
        return f
    }()

    static func begun(_ s: SessionInfo) -> String { date.string(from: s.begun) }

    static func facts(_ s: SessionInfo, rounds: Int?) -> String {
        let time = s.duration < 60 ? "\(Int(s.duration)) s" : "\(Int((s.duration / 60).rounded())) min"
        return ([time] + (rounds.map { [$0 == 1 ? "1 Runde" : "\($0) Runden"] } ?? []) + [size(s.bytes)]).joined(separator: ", ")
    }

    static func rounds(_ entries: [Entry]) -> Int {
        entries.reduce(0) { most, e in
            if case .number(let n)? = e.data?["round"] { max(most, Int(n)) } else { most }
        }
    }
}

/// One session, line by line
struct CourseView: View {
    let model: AppModel
    let session: SessionInfo
    @State private var entries: [Entry]?
    @State private var filter = CourseList.Filter.course
    @State private var shared: Shared?
    @State private var packing = false
    @State private var failed = false
    @State private var asksForDeletion = false

    var body: some View {
        PageFrame(title: SessionText.begun(session), back: model.back) {
            VStack(alignment: .leading, spacing: 14) {
                Text(SessionText.facts(session, rounds: entries.map(SessionText.rounds)) + (session.endedProperly ? "" : ", unerwartet beendet"))
                    .foregroundStyle(session.endedProperly ? Theme.paper.opacity(0.78) : Theme.amber)
                Rows {
                    Button(packing ? "Packe …" : "Teilen") {
                        packing = true
                        failed = false
                        Task {
                            if let url = await Recorder.shared.archive([session]) { shared = Shared(items: [url]) } else { failed = true }
                            packing = false
                        }
                    }
                    .disabled(packing)
                    Button("Löschen") { asksForDeletion = true }
                }
                .buttonStyle(RoomButton())
                .confirmationDialog("Dieses Protokoll löschen?", isPresented: $asksForDeletion, titleVisibility: .visible) {
                    Button("Löschen", role: .destructive) { Task { await Recorder.shared.delete([session]); model.back() } }
                    Button("Abbrechen", role: .cancel) {}
                } message: { Text("Auch die Bilder darin sind dann weg.") }
                if failed { PackingFailed(many: false) }
                CourseList.Picker(filter: $filter)
                if let entries { CourseList(entries: entries, filter: filter) }
            }
        }
        .sharing($shared)
        .task { entries = await Recorder.shared.entries(of: session) }
    }
}

/// Entries as lines; a tap on one shows its numbers
struct CourseList: View {
    enum Filter: String, CaseIterable {
        case course = "Verlauf", problems = "Probleme", all = "Alles"

        func shows(_ e: Entry) -> Bool {
            switch self {
            case .course: e.kind != .performance
            case .problems: [.problem, .error, .unclear].contains(e.kind)
            case .all: true
            }
        }
    }

    struct Picker: View {
        @Binding var filter: Filter
        var body: some View {
            Choice(label: "Was gezeigt wird", options: Filter.allCases.map { .init(value: $0, name: $0.rawValue) }, selection: filter) { filter = $0 }
        }
    }

    let entries: [Entry]
    let filter: Filter
    var newestFirst = false
    @State private var open: Set<Int> = []

    var body: some View {
        let shown = Array(entries.enumerated()).filter { filter.shows($0.element) }
        LazyVStack(alignment: .leading, spacing: 0) {
            if shown.isEmpty { Text(filter == .problems ? "Keine Probleme." : "Noch nichts.").font(.headline).padding(.vertical, 10) }
            ForEach(newestFirst ? shown.reversed() : shown, id: \.offset) { i, entry in line(i, entry) }
        }
    }

    private func line(_ i: Int, _ e: Entry) -> some View {
        Button {
            if open.remove(i) == nil { open.insert(i) }
        } label: {
            HStack(alignment: .firstTextBaseline, spacing: 10) {
                Text(time(e.t)).monospacedDigit().foregroundStyle(Theme.paper.opacity(0.55))
                VStack(alignment: .leading, spacing: 3) {
                    Text(words(e)).foregroundStyle(Filter.problems.shows(e) ? Theme.amber : Theme.paper)
                    if open.contains(i), let data = e.data {
                        Text(data.sorted { $0.key < $1.key }.map { "\($0.key): \($0.value)" }.joined(separator: "\n"))
                            .font(.caption.monospaced())
                            .foregroundStyle(Theme.paper.opacity(0.7))
                    }
                }
                .multilineTextAlignment(.leading)
                .fixedSize(horizontal: false, vertical: true)
            }
            .font(.subheadline)
            .padding(.vertical, 7)
            .frame(maxWidth: .infinity, alignment: .leading)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityHint(e.data == nil ? "" : "Zeigt die Zahlen dazu")
    }

    private static let steps = ["corners": "Blatt suchen", "empty": "Blatt leer?", "colors": "Farben lernen", "pattern": "Muster legen", "clearing": "Abräumen", "rebuild": "Nachbauen"]

    /// The log names the steps as the code does
    private func words(_ e: Entry) -> String {
        guard e.kind == .phase, case .text(let to)? = e.data?["to"], let name = Self.steps[to] else {
            return e.full.replacingOccurrences(of: " cm", with: "\u{00A0}cm") // no line may begin with the unit
        }
        return "Weiter mit: \(name)"
    }

    /// Minutes and seconds since the beginning
    private func time(_ t: Double) -> String { "\(t <= -1 ? "−" : "")\(String(format: "%02d:%02d", Int(abs(t)) / 60, Int(abs(t)) % 60))" }
}
