import SwiftUI

/// The menu: play, and everything around it
struct StartView: View {
    let model: AppModel
    @ScaledMetric(relativeTo: .largeTitle) private var large = 58.0
    @Environment(\.dynamicTypeSize) private var type

    /// The pictures for looking at the app are taken on a Mac and show what an iPhone shows
    private var playable: Bool { AppModel.hasCamera || Launch.snapshots != nil }

    var body: some View {
        GeometryReader { space in
            if space.size.width > space.size.height {
                HStack(spacing: 24) {
                    TableScene().frame(width: space.size.width * 0.46)
                    page(low: true, height: space.size.height)
                }
            } else {
                VStack(spacing: 0) {
                    TableScene().frame(height: space.size.height * (space.size.height < 640 ? 0.27 : space.size.height < 720 ? 0.36 : 0.45))
                    page(low: false, height: 0)
                }
            }
        }
    }

    /// `low`: on its side the phone has little height
    private func page(low: Bool, height: CGFloat) -> some View {
        ScrollView {
            VStack(alignment: .leading, spacing: low ? 10 : 14) {
                Text("Würfelradar")
                    .font(Theme.title(low ? large * 0.8 : large))
                    .lineLimit(1)
                    .minimumScaleFactor(0.5)
                    .accessibilityAddTraits(.isHeader)
                Text("Leg ein Muster, jemand baut es nach. Schnelles Piepen heißt: nah dran.")
                    .font(low ? .body : .title3)
                    .fixedSize(horizontal: false, vertical: true)
                Button { model.start() } label: { Text("Spielen").frame(maxWidth: .infinity) }
                    .buttonStyle(RoomButton(main: true))
                    .disabled(!playable)
                    .padding(.top, 6)
                if !playable {
                    Text("Auf diesem Gerät läuft nur die Demo, es kennt kein ARKit.")
                        .font(.footnote)
                        .foregroundStyle(Theme.amber)
                }
                LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 18), count: type.isAccessibilitySize ? 1 : 2), spacing: 0) {
                    MenuRow("So geht’s") { model.open(.howTo(first: false)) }
                    MenuRow("Einstellungen") { model.open(.settings) }
                    MenuRow("Protokolle") { model.open(.sessions) }
                    MenuRow("Demo") { model.start(demo: true) }
                }
                .padding(.top, 6)
            }
            .padding(.vertical, 8)
            .padding(.horizontal, 22)
            .frame(maxWidth: Theme.column)
            .frame(maxWidth: .infinity, minHeight: height)
        }
        .scrollBounceBehavior(.basedOnSize)
        .plainEdges()
    }
}
