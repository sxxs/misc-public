import RadarTypes
import SwiftUI

/// The game in five pictures
struct HowToView: View {
    let model: AppModel
    /// Opened by itself before the first game
    let first: Bool
    @State private var step = 0
    @Environment(\.calm) private var still
    @ScaledMetric(relativeTo: .largeTitle) private var large = 44.0

    private static let steps: [(title: String, text: String)] = [
        ("Feld abstecken", "Stell vier Hütchen oder Würfel als Ecken auf den Tisch, am besten ein rotes, gelbes, grünes und blaues. Dann kennt die App die Farben gleich. Ein Blatt Papier geht auch."),
        ("iPhone hinstellen", "Stell das iPhone in ein Glas oder lehn es daran, hochkant oder quer. Die Kamera muss alle vier Ecken sehen. Danach nicht mehr verschieben."),
        ("Muster legen", "Leg zwei Teile in das Feld, Würfel oder Hütchen, und tippe auf „Merken“. Die App merkt sich, wo sie liegen. Dann räumst du ab."),
        ("Nachbauen", "Jemand anderes baut das Muster aus dem Gedächtnis nach. Hand weg, und die App prüft von selbst. Danach klingen nur die Teile, die sich bewegt haben."),
        ("Hinhören", "Je schneller es piept, desto näher liegt das Teil an seinem Platz. Ein langer Ton: Es sitzt."),
    ]

    /// Whoever has chosen only the beeps never hears the two notes
    private func text(_ i: Int) -> String {
        guard i == 4 else { return Self.steps[i].text }
        let trend = model.settings.help == .beeps ? "" : " Zwei kurze Töne danach: Steigen sie, liegt es näher als vorher, fallen sie, weiter weg."
        return "\(Self.steps[i].text)\(trend) „Noch mal“ spielt alles von vorn."
    }

    var body: some View {
        GeometryReader { space in
            let wide = space.size.width > space.size.height
            VStack(spacing: 0) {
                HStack {
                    Button { model.close() } label: { Image(systemName: "chevron.left").font(.title3.weight(.semibold)) }
                        .accessibilityLabel("Zurück zum Menü")
                    Spacer()
                    if first, step < 4 { Button("Überspringen") { model.back() } }
                }
                .buttonStyle(RoomButton(quiet: true))
                .padding(.horizontal, 6)
                if wide {
                    HStack(spacing: 24) {
                        picture.frame(width: space.size.width * 0.46)
                        VStack(spacing: 0) { words; buttons }
                    }
                } else {
                    picture.frame(height: space.size.height * (space.size.height < 640 ? 0.3 : space.size.height < 720 ? 0.42 : 0.5))
                    words
                    buttons
                }
            }
        }
        .contentShape(Rectangle())
        .gesture(DragGesture(minimumDistance: 40).onEnded { drag in
            guard abs(drag.translation.width) > 1.5 * abs(drag.translation.height) else { return }
            go(drag.translation.width < 0 ? 1 : -1)
        })
        #if DEBUG
        .onChange(of: Snapshots.round.story) { step = Snapshots.round.story }
        #endif
        .accessibilityAction(.escape) { model.close() }
    }

    private func go(_ by: Int) {
        let next = min(Self.steps.count - 1, max(0, step + by))
        withAnimation(still ? nil : .easeInOut(duration: 0.3)) { step = next }
        AccessibilityNotification.Announcement("\(Self.steps[next].title). \(text(next))").post()
    }

    private var words: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 10) {
                Text(Self.steps[step].title)
                    .font(Theme.title(large))
                    .lineLimit(1)
                    .minimumScaleFactor(0.5)
                    .accessibilityAddTraits(.isHeader)
                // Before the words: on a small iPhone they are longer than the screen
                if step == 4 { SampleButton(model: model, names: false).padding(.bottom, 4) }
                Text(text(step)).font(.title3).fixedSize(horizontal: false, vertical: true)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.vertical, 12)
        }
        .scrollBounceBehavior(.basedOnSize)
        .plainEdges()
        .padding(.horizontal, 22)
        .frame(maxWidth: Theme.column + 44)
    }

    private var buttons: some View {
        ViewThatFits(in: .horizontal) {
            HStack(spacing: 8) {
                Dots(count: Self.steps.count, current: step).accessibilityLabel("Bild \(step + 1) von \(Self.steps.count)")
                Spacer(minLength: 0)
                moves
            }
            HStack(spacing: 8) { moves }
            VStack(spacing: 8) { moves }
        }
        .padding(.horizontal, 22)
        .padding(.vertical, 12)
        .frame(maxWidth: Theme.column + 44)
    }

    @ViewBuilder private var moves: some View {
        if step > 0 { Button("Zurück") { go(-1) }.buttonStyle(RoomButton(quiet: true)).fixedSize() }
        Button(step < 4 ? "Weiter" : first ? "Los geht’s" : "Fertig") { step < 4 ? go(1) : model.back() }.buttonStyle(RoomButton(main: true)).fixedSize()
    }

    @ViewBuilder private var picture: some View {
        switch step {
        case 0: TableScene(dice: [])
        case 1: LeaningPhone()
        case 2: TableScene(dice: Self.pattern, rings: Self.pattern.map { .init(color: $0.color, x: $0.x, y: $0.y) }, beam: false)
        case 3: TableScene(dice: Self.copy, wanted: Self.pattern.map { .init(color: $0.color, x: $0.x, y: $0.y) }, beam: false)
        default: Beeps(sounding: model.sampling)
        }
    }

    private static let pattern: [TableScene.Die] = [.init(color: .blau, x: 15, y: 15, turn: 0.5), .init(color: .gelb, x: 23, y: 7.5, turn: 0.2), .init(color: .rot, x: 7, y: 6.5, turn: 0.8)]
    private static let copy: [TableScene.Die] = [.init(color: .blau, x: 14.2, y: 14.4, turn: 0.1), .init(color: .gelb, x: 21.5, y: 14.8, turn: 0.7), .init(color: .rot, x: 7.7, y: 6, turn: 0.3)]
}

/// Seen from the side: the phone looks over a low glass down at the field between the pawns
private struct LeaningPhone: View {
    var body: some View {
        Canvas { pen, size in
            let k = min(size.width / 400, size.height / 300)
            var pen = pen
            pen.translateBy(x: size.width / 2 - 200 * k, y: size.height / 2 - 150 * k)
            pen.scaleBy(x: k, y: k)
            let eye = CGPoint(x: 124, y: 104), floor = 232.0
            let table = Path { p in p.move(to: CGPoint(x: -200, y: floor)); p.addLine(to: CGPoint(x: 600, y: floor)) }
            pen.stroke(table, with: .color(Theme.paper.opacity(0.35)), lineWidth: 2)

            let cone = Path { p in p.addLines([eye, CGPoint(x: 376, y: floor - 3), CGPoint(x: 186, y: floor - 3)]); p.closeSubpath() }
            pen.fill(cone, with: .linearGradient(Gradient(colors: [Theme.glow.opacity(0.55), Theme.glow.opacity(0.08)]), startPoint: eye, endPoint: CGPoint(x: 290, y: floor)))
            for (x, color) in [(196.0, PieceColor.rot), (366, .gelb)] {
                let body = Path { p in p.addLines([CGPoint(x: x - 9, y: floor - 1), CGPoint(x: x - 2.5, y: floor - 24), CGPoint(x: x + 2.5, y: floor - 24), CGPoint(x: x + 9, y: floor - 1)]); p.closeSubpath() }
                pen.fill(body, with: .color(color.paint))
                pen.fill(Path(ellipseIn: CGRect(x: x - 6.5, y: floor - 34, width: 13, height: 13)), with: .color(color.paint))
            }
            for (x, color) in [(252.0, PieceColor.gruen), (310, .blau)] {
                pen.fill(Path(roundedRect: CGRect(x: x - 9, y: floor - 19, width: 18, height: 18), cornerRadius: 3), with: .color(color.paint))
            }

            let glass = Path { p in p.addLines([CGPoint(x: 122, y: 150), CGPoint(x: 128, y: floor - 1), CGPoint(x: 164, y: floor - 1), CGPoint(x: 170, y: 150)]) }
            pen.fill(glass, with: .color(Theme.paper.opacity(0.10)))
            pen.stroke(glass, with: .color(Theme.paper.opacity(0.75)), style: StrokeStyle(lineWidth: 2.5, lineJoin: .round))

            var phone = pen
            phone.translateBy(x: 86, y: floor - 1)
            phone.rotate(by: .degrees(15))
            phone.fill(Path(roundedRect: CGRect(x: -5, y: -146, width: 11, height: 146), cornerRadius: 4), with: .color(Theme.paper))
            phone.fill(Path(roundedRect: CGRect(x: 5, y: -138, width: 5, height: 20), cornerRadius: 2), with: .color(Theme.paper))
        }
        .accessibilityHidden(true)
    }
}

/// What far, near and hit sound like, one line each
private struct Beeps: View {
    let sounding: Int?

    var body: some View {
        VStack(alignment: .leading, spacing: 22) {
            line(0, "weit weg", .blau) { HStack(spacing: 0) { ForEach(0..<3, id: \.self) { _ in dot; Spacer(minLength: 0) } } }
            line(1, "nah dran", .gelb) { HStack(spacing: 0) { ForEach(0..<9, id: \.self) { _ in dot; Spacer(minLength: 0) } } }
            line(2, "sitzt", .rot) { Capsule().frame(height: 12) }
        }
        .padding(.horizontal, 30)
        .frame(maxWidth: 480, maxHeight: .infinity)
        .accessibilityHidden(true)
    }

    private var dot: some View { Capsule().frame(width: 7, height: 26) }

    private func line(_ i: Int, _ name: String, _ color: PieceColor, @ViewBuilder _ tones: () -> some View) -> some View {
        HStack(spacing: 16) {
            RoundedRectangle(cornerRadius: 5).fill(color.paint).frame(width: 30, height: 30)
            Text(name).font(.headline).frame(width: 82, alignment: .leading).lineLimit(1).minimumScaleFactor(0.6)
            tones().foregroundStyle(Theme.paper).frame(maxWidth: .infinity, alignment: .leading)
        }
        .opacity(sounding == nil || sounding == i ? 1 : 0.35)
        .animation(.easeOut(duration: 0.15), value: sounding)
    }
}

/// Plays far, near and hit and shows which one is sounding
struct SampleButton: View {
    let model: AppModel
    /// Not beside a picture that shows them, too
    var names = true

    var body: some View {
        Rows(spacing: 12) {
            Button { model.playSample() } label: { Label("Probe hören", systemImage: "speaker.wave.2") }.buttonStyle(RoomButton())
            if names { HStack(spacing: 12) {
                ForEach(Array(["weit", "nah", "Treffer"].enumerated()), id: \.offset) { i, name in
                    Text(name).font(.subheadline.weight(model.sampling == i ? .bold : .regular)).foregroundStyle(Theme.paper.opacity(model.sampling == i ? 1 : 0.6))
                }
            }
            .frame(minHeight: 44)
            .accessibilityHidden(true) }
        }
    }
}
