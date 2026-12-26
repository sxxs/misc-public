import SwiftUI

/// Something went wrong: says what, keeps the picture and the seconds before it, and goes back to the game
struct ReportView: View {
    let model: AppModel
    @State private var choice: String?
    @State private var text = ""
    @State private var done = false
    @State private var picture = true
    /// The answer of the recorder in words
    @State private var outcome = ""
    @FocusState private var writing: Bool
    @ScaledMetric(relativeTo: .largeTitle) private var large = 50.0
    @Environment(\.dynamicTypeSize) private var type

    private static let choices = ["Farbe falsch", "Ort falsch", "Hand nicht erkannt", "Kein Ton", "Blatt sitzt falsch", "Sonstiges"]

    var body: some View {
        if done {
            VStack(spacing: 4) {
                Text(model.reported == .nothing ? "Das ging nicht" : "Gemerkt").font(Theme.title(large))
                Text(outcome.isEmpty ? " " : outcome).foregroundStyle(Theme.paper.opacity(0.78)).multilineTextAlignment(.center)
            }
            .padding(.horizontal, 22)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .accessibilityElement(children: .combine)
            .task {
                // Usually a moment. Whoever is packing logs at the same time does not have to wait for it.
                for _ in 0..<30 where model.reported == nil { try? await Task.sleep(for: .seconds(0.05)) }
                let less = model.reported == .nothing || (picture && model.reported == .noPicture)
                outcome = model.reported == .nothing ? "Vielleicht ist der Speicher voll." : less ? "Es steht im Protokoll, aber ohne Bild." : "Es steht im Protokoll."
                AccessibilityNotification.Announcement(model.reported == .nothing ? "Das ging nicht" : "Gemerkt. \(outcome)").post()
                try? await Task.sleep(for: .seconds(less ? 2.6 : 1.3))
                if !Task.isCancelled { model.closeMenu() }
            }
        } else {
            GeometryReader { space in form(wide: space.size.width > space.size.height) }
        }
    }

    private var ready: Bool { choice != nil || !text.isEmpty }

    private func keep() {
        writing = false
        model.report(choice ?? "Sonstiges", text, picture: picture)
        done = true
    }

    private func form(wide: Bool) -> some View {
        PageFrame(title: "Problem melden", back: model.back, action: wide ? ("Merken", ready, keep) : nil) {
            VStack(alignment: .leading, spacing: 18) {
                Text("Was war los? Die Sekunden vor dem Menü kommen mit ins Protokoll\(model.preferences.keepsPictures ? ", dazu das letzte Bild" : "").")
                    .foregroundStyle(Theme.paper.opacity(0.78))
                    .fixedSize(horizontal: false, vertical: true)
                LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 8), count: type.isAccessibilitySize ? 1 : wide ? 3 : 2), spacing: 8) {
                    ForEach(Self.choices, id: \.self) { name in
                        let chosen = name == choice
                        Button { choice = name } label: {
                            Text(name)
                                .font(.subheadline.weight(.semibold))
                                .multilineTextAlignment(.center)
                                .padding(.horizontal, 8)
                                .frame(maxWidth: .infinity, minHeight: 52)
                                .foregroundStyle(chosen ? Theme.ink : Theme.paper)
                                .background {
                                    let shape = RoundedRectangle(cornerRadius: 5)
                                    if chosen { shape.fill(Theme.paper) } else { shape.strokeBorder(Theme.paper.opacity(0.28)) }
                                }
                                .contentShape(Rectangle())
                        }
                        .buttonStyle(.plain)
                        .accessibilityAddTraits(chosen ? .isSelected : [])
                    }
                }
                VStack(alignment: .leading, spacing: 8) {
                    TextField("Mehr dazu, wenn du magst", text: $text, prompt: Text("Mehr dazu, wenn du magst").foregroundStyle(Theme.paper.opacity(0.6)), axis: .vertical)
                        .lineLimit(1...4)
                        .focused($writing)
                        .submitLabel(.done)
                        .frame(minHeight: 44)
                        .onChange(of: text) {
                            guard text.contains("\n") else { return }
                            text = text.replacingOccurrences(of: "\n", with: "") // the key says "done"
                            writing = false
                        }
                    Hairline()
                }
                if !model.preferences.keepsPictures {
                    SwitchRow(title: "Bild mitgeben", line: "Nur dieses eine, das letzte vor dem Menü.", isOn: $picture)
                }
                if !wide {
                    Button { keep() } label: { Text("Merken").frame(maxWidth: .infinity) }.buttonStyle(RoomButton(main: true)).disabled(!ready)
                }
            }
        }
        #if DEBUG
        .task { if Launch.snapshots != nil { choice = "Ort falsch" } }
        .onChange(of: Snapshots.round.reported) { if Snapshots.round.reported { keep() } }
        #endif
    }
}
