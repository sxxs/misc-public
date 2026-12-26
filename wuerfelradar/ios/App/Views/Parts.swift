import SwiftUI

/// A page that lies over the start or the game: way back, title, content
struct PageFrame<Content: View>: View {
    let title: String
    let back: () -> Void
    /// Beside the title, for a page whose end lies below the edge when the phone is on its side
    var action: (name: String, works: Bool, run: () -> Void)?
    @ViewBuilder let content: Content
    @ScaledMetric(relativeTo: .title) private var large = 34.0

    var body: some View {
        VStack(spacing: 0) {
            HStack(spacing: 2) {
                Button(action: back) { Image(systemName: "chevron.left").font(.title3.weight(.semibold)) }
                    .buttonStyle(RoomButton(quiet: true))
                    .accessibilityLabel("Zurück")
                Text(title)
                    .font(Theme.title(large))
                    .lineLimit(1)
                    .minimumScaleFactor(0.5)
                    .accessibilityAddTraits(.isHeader)
                Spacer(minLength: 0)
                if let action { Button(action.name, action: action.run).buttonStyle(RoomButton(main: true)).disabled(!action.works) }
            }
            .padding(.leading, 6)
            .padding(.trailing, 22)
            .frame(maxWidth: Theme.column + 32)
            .frame(minHeight: 56)
            ScrollView {
                content
                    .frame(maxWidth: Theme.column, alignment: .leading)
                    .padding(.horizontal, 22)
                    .padding(.top, 6)
                    .padding(.bottom, 28)
                    .frame(maxWidth: .infinity)
            }
            .plainEdges()
            .scrollDismissesKeyboard(.interactively)
        }
        .accessibilityAction(.escape, back)
    }
}

struct Hairline: View {
    var body: some View { Rectangle().fill(Theme.paper.opacity(0.18)).frame(height: 1).accessibilityHidden(true) }
}

/// One line of a menu: a word as on a poster, below it what it means if that is not clear
struct MenuRow: View {
    let title: String
    var line = ""
    let action: () -> Void
    @ScaledMetric(relativeTo: .title2) private var size = 24.0
    @Environment(\.isEnabled) private var enabled

    init(_ title: String, _ line: String = "", action: @escaping () -> Void) {
        self.title = title; self.line = line; self.action = action
    }

    var body: some View {
        Button(action: action) {
            VStack(alignment: .leading, spacing: 1) {
                Text(title).font(Theme.title(size)).lineLimit(1).minimumScaleFactor(0.6)
                if !line.isEmpty { Text(line).font(.footnote).foregroundStyle(Theme.paper.opacity(0.65)).multilineTextAlignment(.leading) }
            }
            .padding(.vertical, 8)
            .frame(maxWidth: .infinity, minHeight: 50, alignment: .leading)
            .contentShape(Rectangle())
        }
        .buttonStyle(Pressed())
        .overlay(alignment: .top) { Hairline() }
        .opacity(enabled ? 1 : 0.35)
    }

    private struct Pressed: ButtonStyle {
        func makeBody(configuration: Configuration) -> some View { configuration.label.opacity(configuration.isPressed ? 0.5 : 1) }
    }
}

/// Heading and explanation of a setting
struct SettingText: View {
    let title: String
    var line = ""

    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(title).font(.headline)
            if !line.isEmpty { Text(line).font(.subheadline).foregroundStyle(Theme.paper.opacity(0.68)) }
        }
        .fixedSize(horizontal: false, vertical: true)
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

struct SwitchRow: View {
    let title: String
    var line = ""
    @Binding var isOn: Bool

    var body: some View {
        Toggle(isOn: $isOn) { SettingText(title: title, line: line) }
            .toggleStyle(.switch)
            .tint(Theme.sea)
            .frame(minHeight: 44)
    }
}

/// One strip, the chosen part of it is paper. Falls into rows when the words do not fit side by side.
struct Choice<Value: Hashable>: View {
    struct Option { var value: Value; var name: String; var detail = "" }
    let label: String
    let options: [Option]
    let selection: Value?
    let choose: (Value) -> Void

    var body: some View {
        ViewThatFits(in: .horizontal) {
            HStack(spacing: 0) { parts }
            VStack(spacing: 0) { parts }
        }
        .overlay { RoundedRectangle(cornerRadius: 5).strokeBorder(Theme.paper.opacity(0.28)) }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(label)
    }

    private var parts: some View {
        ForEach(options, id: \.value) { option in
            let chosen = option.value == selection
            Button { choose(option.value) } label: {
                VStack(spacing: 1) {
                    Text(option.name).font(.headline)
                    if !option.detail.isEmpty { Text(option.detail).font(.footnote).opacity(0.75) }
                }
                .lineLimit(1)
                .fixedSize()
                .padding(.horizontal, 10)
                .padding(.vertical, 6)
                .frame(maxWidth: .infinity, minHeight: 50)
                .foregroundStyle(chosen ? Theme.ink : Theme.paper)
                .background { if chosen { RoundedRectangle(cornerRadius: 5).fill(Theme.paper) } }
                .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .accessibilityElement(children: .combine)
            .accessibilityAddTraits(chosen ? [.isButton, .isSelected] : .isButton)
        }
    }
}

/// How far somebody has come
struct Dots: View {
    let count: Int, current: Int

    var body: some View {
        HStack(spacing: 9) {
            ForEach(0..<count, id: \.self) { i in
                Circle()
                    .fill(i <= current ? Theme.paper.opacity(i == current ? 1 : 0.45) : .clear)
                    .strokeBorder(Theme.paper.opacity(i > current ? 0.45 : 0), lineWidth: 1.5)
                    .frame(width: i == current ? 13 : 9, height: i == current ? 13 : 9)
            }
        }
        .frame(height: 13)
        .animation(.easeOut(duration: 0.25), value: current)
        .accessibilityElement()
    }
}

struct Shared: Identifiable {
    let id = UUID()
    let items: [Any]
}

extension View {
    func sharing(_ shared: Binding<Shared?>) -> some View {
        sheet(item: shared, onDismiss: ShareFolder.clearSoon) { ShareSheet(items: $0.items).presentationDetents([.medium, .large]) }
    }
}

struct ShareSheet: UIViewControllerRepresentable {
    let items: [Any]

    func makeUIViewController(context: Context) -> UIActivityViewController {
        let sheet = UIActivityViewController(activityItems: items, applicationActivities: nil)
        // Saving to the photo library would need a permission, and iOS ends an app that has not asked for it
        sheet.excludedActivityTypes = [.saveToCameraRoll, .assignToContact]
        return sheet
    }

    func updateUIViewController(_ sheet: UIActivityViewController, context: Context) {}
}
