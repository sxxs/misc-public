import RadarGame
import SwiftUI

/// The menu of the running game. As long as it is open nothing is measured and nothing plays.
struct PauseView: View {
    let model: AppModel
    @State private var asksForEnd = false
    @ScaledMetric(relativeTo: .largeTitle) private var large = 50.0
    @Environment(\.dynamicTypeSize) private var type

    var body: some View {
        GeometryReader { space in
            if space.size.width > space.size.height {
                HStack(alignment: .top, spacing: 28) {
                    VStack(alignment: .leading, spacing: 14) { head }.frame(width: space.size.width * 0.36, alignment: .leading)
                    ScrollView {
                        // Side by side everything fits without scrolling
                        LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 22, alignment: .top), count: type.isAccessibilitySize ? 1 : 2), alignment: .leading, spacing: 4) { rows }
                            .padding(.vertical, 14)
                    }
                    .scrollBounceBehavior(.basedOnSize)
                    .plainEdges()
                }
                .padding(.horizontal, 22)
                .padding(.top, 14)
            } else {
                ScrollView {
                    VStack(alignment: .leading, spacing: 14) {
                        head
                        VStack(spacing: 0) { rows }.padding(.top, 6)
                    }
                    .frame(maxWidth: Theme.column)
                    .padding(.horizontal, 22)
                    .padding(.vertical, 16)
                    .frame(maxWidth: .infinity)
                }
                .plainEdges()
            }
        }
        .accessibilityAction(.escape) { model.closeMenu() }
    }

    @ViewBuilder private var head: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text("Pause").font(Theme.title(large)).accessibilityAddTraits(.isHeader)
            Text(place).foregroundStyle(Theme.paper.opacity(0.68))
        }
        Button { model.closeMenu() } label: { Text("Weiter").frame(maxWidth: .infinity) }
            .buttonStyle(RoomButton(main: true))
    }

    private var place: String {
        switch model.phase {
        case .corners, .empty: "Beim Ausrichten des Felds"
        case .colors: "Beim Lernen der Farben"
        case .pattern: "Vor der nächsten Runde"
        case .clearing: "Runde \(model.now.round), beim Abräumen"
        case .rebuild: "Runde \(model.now.round), beim Nachbauen"
        }
    }

    @ViewBuilder private var rows: some View {
        MenuRow("Neues Muster", model.canStartPattern ? "Das jetzige geht dabei verloren." : "") { model.closeMenu { model.newPattern() } }.disabled(!model.canStartPattern)
        MenuRow("Feld neu ausrichten", model.keepsPattern ? "Das Muster bleibt." : "") { model.closeMenu { model.searchSheet() } }
        MenuRow("Farben neu lernen", model.keepsPattern ? "Das Muster geht dabei verloren." : "") { model.closeMenu { model.learnAgain() } }
            .disabled(!model.canLearnAgain)
        MenuRow("Einstellungen") { model.open(.settings) }
        MenuRow("Diagnose", "Zeigt, was die App sieht, auch das Muster.") { model.closeMenu(goesOn: true) { model.showsDiagnosis = true } }
        MenuRow("Problem melden", "Schreibt ins Protokoll, was gerade los war.") { model.open(.report) }
        MenuRow(model.isDemo ? "Demo beenden" : "Spiel beenden") {
            if model.learnedColors, !model.isDemo { asksForEnd = true } else { model.leave() }
        }
        .confirmationDialog("Spiel beenden?", isPresented: $asksForEnd, titleVisibility: .visible) {
            Button("Beenden", role: .destructive) { model.leave() }
            Button("Abbrechen", role: .cancel) {}
        } message: { Text("Das nächste Spiel beginnt wieder mit dem Feld und den Farben.") }
    }
}
