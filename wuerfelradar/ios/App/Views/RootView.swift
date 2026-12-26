import AVFoundation
import RadarGame
import RadarTypes
import SwiftUI

struct RootView: View {
    let model: AppModel
    @Environment(\.scenePhase) private var scene
    @Environment(\.calm) private var still

    var body: some View {
        ZStack {
            Theme.room.ignoresSafeArea()
            Group {
                switch model.screen {
                case .start: StartView(model: model)
                case .play: PlayView(model: model)
                }
            }
            .accessibilityHidden(model.menuOpen || !model.pages.isEmpty)
            if model.menuOpen { layer { PauseView(model: model) }.accessibilityHidden(!model.pages.isEmpty) }
            if let page = model.pages.last { layer { view(page) }.id(page) }
        }
        .animation(.easeOut(duration: 0.2), value: model.pages)
        .animation(.easeOut(duration: 0.2), value: model.menuOpen)
        .onChange(of: model.pages) { AccessibilityNotification.ScreenChanged().post() }
        .onChange(of: model.menuOpen) { AccessibilityNotification.ScreenChanged().post() }
        .foregroundStyle(Theme.paper)
        .environment(model.listener)
        .tint(Theme.glow)
        .preferredColorScheme(.dark)
        .dynamicTypeSize(...DynamicTypeSize.accessibility3)
        .onChange(of: scene) { _, new in
            if new == .background { model.background() }
            if new == .active { model.foreground() }
            keepAwake()
        }
        .onChange(of: model.screen) { keepAwake() }
        .onChange(of: model.paused) { keepAwake() }
        .task {
            #if targetEnvironment(macCatalyst)
            await MacWindow.prepare()
            #endif
            #if DEBUG
            if let folder = Launch.snapshots {
                Snapshots.watch(model, seconds: 120 + 90 * Double(Launch.rounds))
                await Snapshots.take("00-start", folder)
                await Director.tour(model)
            }
            #endif
            if Launch.demo { model.start(demo: true) }
        }
    }

    /// Covers everything below it, for the eye and for the finger
    private func layer(@ViewBuilder _ content: () -> some View) -> some View {
        ZStack {
            Theme.room.ignoresSafeArea().contentShape(Rectangle())
            content()
        }
        .transition(still ? .opacity : .opacity.combined(with: .offset(y: 14)))
    }

    @ViewBuilder private func view(_ page: AppModel.Page) -> some View {
        switch page {
        case .howTo(let first): HowToView(model: model, first: first)
        case .settings: SettingsView(model: model)
        case .tuning: TuningView(model: model)
        case .sessions: SessionsView(model: model)
        case .course(let session): CourseView(model: model, session: session)
        case .report: ReportView(model: model)
        }
    }

    /// Nobody touches the phone while playing, it must not go to sleep. A forgotten menu may.
    private func keepAwake() {
        UIApplication.shared.isIdleTimerDisabled = model.screen == .play && !model.paused && scene != .background
    }
}

struct PlayView: View {
    let model: AppModel

    var body: some View {
        GeometryReader { space in
            let upright = space.size.width <= space.size.height
            RoomLayout(aspect: aspect, diagnosis: model.showsDiagnosis, top: model.preferences.controlsOnTop) {
                StageView(model: model)
                HeaderView(model: model, upright: upright)
                ControlsView(model: model)
                // The word beside the sign only where it does not push a button into a second row
                MenuButton(model: model, named: upright && space.size.width > 360)
                if model.showsDiagnosis { DiagnosisView(model: model, inset: upright ? 16 : 0) }
            }
            // Whoever taps the words or the dark room beside the picture means the picture, too. Buttons go first.
            .contentShape(Rectangle())
            .gesture(TapGesture().onEnded { model.tap() }, including: model.canTap && !model.showsDiagnosis ? .all : .subviews)
        }
        .statusBarHidden()
        .persistentSystemOverlays(.hidden)
        .onChange(of: model.phase) { AccessibilityNotification.Announcement(HeaderView.words(model).title).post() }
    }

    private var aspect: CGFloat {
        let s = model.pictureSize
        return model.quarterTurns % 2 == 0 ? s.width / s.height : s.height / s.width
    }
}

/// Upright: buttons, words, picture. On its side: picture left, buttons and words beside it. The buttons can also be
/// the last instead of the first. One layout for all, so that turning the phone does not build the picture anew.
struct RoomLayout: Layout {
    /// Width by height of the upright picture
    var aspect: CGFloat
    var diagnosis: Bool
    /// Where the buttons are
    var top: Bool

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        proposal.replacingUnspecifiedDimensions(by: CGSize(width: 390, height: 844))
    }

    func placeSubviews(in box: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let (stage, words, buttons, menu, numbers) = (0, 1, 2, 3, 4)
        func put(_ i: Int, _ frame: CGRect) {
            guard subviews.indices.contains(i) else { return }
            subviews[i].place(at: frame.origin, proposal: ProposedViewSize(CGSize(width: max(0, frame.width), height: max(0, frame.height))))
        }
        func height(_ i: Int, _ width: CGFloat) -> CGFloat { subviews[i].sizeThatFits(ProposedViewSize(width: width, height: nil)).height }
        let pad: CGFloat = 16, menuSize = subviews[menu].sizeThatFits(.unspecified)
        /// The row of buttons, the menu always in the same place at its end
        func row(_ width: CGFloat) -> CGFloat { max(menuSize.height, height(buttons, width - menuSize.width - 8)) }
        func putRow(_ x: CGFloat, _ y: CGFloat, _ width: CGFloat, _ tall: CGFloat) {
            put(buttons, CGRect(x: x, y: y, width: width - menuSize.width - 8, height: tall))
            put(menu, CGRect(x: x + width - menuSize.width, y: top ? y : y + tall - menuSize.height, width: menuSize.width, height: menuSize.height))
        }
        func hideRow() { for i in [buttons, menu] { put(i, CGRect(x: box.minX, y: box.maxY + 4000, width: 300, height: 60)) } }

        if box.width > box.height {
            let side = min(box.width * 0.46, max(diagnosis ? 300 : 236, box.width - box.height * aspect - pad))
            let width = box.width - side - pad, tall = min(box.height, width / aspect)
            put(stage, CGRect(x: box.minX + (width - tall * aspect) / 2, y: box.midY - tall / 2, width: tall * aspect, height: tall))
            let x = box.minX + width + pad, edge: CGFloat = 8, column = side - edge
            if diagnosis {
                let head = min(height(words, column).rounded(.up), box.height * 0.3)
                hideRow()
                put(words, CGRect(x: x, y: box.minY + 4, width: column, height: head))
                put(numbers, CGRect(x: x, y: box.minY + head + 12, width: column, height: box.height - head - 12))
            } else {
                let foot = row(column)
                // The buttons go first, the words get smaller when there is not enough room beside them
                let head = min(height(words, column).rounded(.up), box.height - 2 * edge - foot - 12)
                putRow(x, top ? box.minY + edge : box.maxY - foot - edge, column, foot)
                put(words, CGRect(x: x, y: box.minY + edge + (top ? foot + 12 : 0), width: column, height: head))
            }
        } else {
            let inner = box.width - 2 * pad, x = box.minX + pad
            let foot = diagnosis ? 0 : row(inner), head = min(height(words, inner).rounded(.up), box.height * 0.5 - (diagnosis ? 0 : 50))
            let room = box.height - head - foot - 4 - 12 - 12 - 8 // gaps: above, round the words, at the end
            let picture = min(diagnosis ? box.height * 0.46 : room, box.width / aspect)
            let spare = max(0, diagnosis ? 0 : room - picture)
            let start = box.minY + 4 + (top && !diagnosis ? foot + 12 : 0), y = start + head + 12 + spare * 0.4
            put(words, CGRect(x: x, y: start, width: inner, height: head))
            put(stage, CGRect(x: box.midX - picture * aspect / 2, y: y, width: picture * aspect, height: picture))
            if diagnosis {
                hideRow()
                put(numbers, CGRect(x: box.minX, y: y + picture + 4, width: box.width, height: box.maxY - y - picture - 4))
            } else {
                putRow(x, top ? box.minY + 4 : box.maxY - foot - 8, inner, foot)
            }
        }
    }
}

struct HeaderView: View {
    let model: AppModel
    var upright = true
    @Environment(Listener.self) private var listener: Listener?
    @ScaledMetric(relativeTo: .largeTitle) private var large = 50.0
    @ScaledMetric(relativeTo: .title2) private var small = 24.0

    static func words(_ model: AppModel) -> (title: String, hint: String, alarm: Bool) {
        var words = news(model)
        words.hint = words.hint.replacingOccurrences(of: " cm", with: "\u{00A0}cm") // no line may begin with the unit
        return words
    }

    private static func news(_ model: AppModel) -> (title: String, hint: String, alarm: Bool) {
        if let trouble = model.trouble { return (model.phase == .corners ? "Kamera" : model.title, trouble, true) }
        guard model.phase == .corners else {
            var lost = false
            if case .normal = model.tracking {} else { lost = true }
            if model.celebrating { return ("Alles richtig!", model.now.verdict?.text ?? "", lost) }
            return (model.title, model.hint, lost)
        }
        if model.corners.still == nil {
            switch model.tracking {
            case .normal: break
            case .limited(let text), .unavailable(let text): return ("Wo ist das Feld?", text, true)
            }
        }
        return (model.corners.title, model.corners.hint, model.corners.problem != nil || (model.corners.field == nil && model.corners.obstacle != nil))
    }

    var body: some View {
        let compact = model.showsDiagnosis
        VStack(alignment: .leading, spacing: 6) {
            if !compact {
                HStack(spacing: 10) {
                    Dots(count: 4, current: step).accessibilityLabel("Schritt \(step + 1) von 4: \(["Feld", "Farben", "Muster", "Nachbauen"][step])")
                    if model.isDemo { Text("Demo").font(.subheadline).foregroundStyle(Theme.paper.opacity(0.65)) }
                    if listener?.isListening == true {
                        Label("Ich höre zu", systemImage: "mic.fill").font(.subheadline).foregroundStyle(Theme.glow)
                    } else if model.preferences.listens, listener?.problem != nil { // the reason is in the settings
                        Label("Ich höre nicht zu", systemImage: "mic.slash").font(.subheadline).foregroundStyle(Theme.amber)
                    }
                }
                .lineLimit(1)
                .minimumScaleFactor(0.7)
                .frame(minHeight: 22)
            }
            if compact { title(1) } else {
                // An iPhone on its side has little height
                ViewThatFits(in: .vertical) {
                    text(1, .body)
                    text(0.8, .callout)
                    text(0.62, .subheadline)
                    text(0.5, .footnote)
                }
            }
        }
        .frame(maxWidth: .infinity, alignment: .topLeading)
    }

    private func title(_ scale: Double) -> some View {
        let compact = model.showsDiagnosis, size = (compact ? small : large) * scale
        return Text(Self.words(model).title)
            .font(Theme.title(size))
            .lineLimit(upright || compact ? 1 : 3)
            .minimumScaleFactor(0.5)
            .accessibilityAddTraits(.isHeader)
            .frame(minHeight: size * 1.19, alignment: .leading)
    }

    private func text(_ scale: Double, _ font: Font) -> some View {
        let words = Self.words(model)
        return VStack(alignment: .leading, spacing: 6) {
            title(scale)
            // At least as high as three lines, so that the picture stays where it is when the words change
            ZStack(alignment: .topLeading) {
                Text("\n\n").hidden().accessibilityHidden(true)
                Text(words.hint)
                    .foregroundStyle(words.alarm ? Theme.amber : Theme.paper.opacity(0.78))
                    .minimumScaleFactor(0.75)
            }
            .font(font)
        }
    }

    private var step: Int {
        switch model.phase {
        case .corners, .empty: 0
        case .colors: 1
        case .pattern, .clearing: 2
        case .rebuild: 3
        }
    }
}

/// Opens at a clean tap only: a sleeve that wipes over it or an elbow that rests on it does nothing
private struct MenuButton: View {
    let model: AppModel
    /// With the word, not only the sign
    let named: Bool
    @GestureState private var touched = false
    @State private var since = Date.distantPast

    var body: some View {
        HStack(spacing: 7) {
            Image(systemName: "line.3.horizontal")
            if named { Text("Menü") }
        }
            .font(.subheadline.weight(.medium))
            .lineLimit(1)
            .fixedSize()
            .padding(.horizontal, 14)
            .frame(minWidth: 56, minHeight: 56)
            .background { RoundedRectangle(cornerRadius: 5).strokeBorder(Theme.paper.opacity(0.28)) }
            .opacity(touched ? 0.6 : 1)
            .contentShape(Rectangle())
            .onChange(of: touched) { if touched { since = Date() } }
            .gesture(DragGesture(minimumDistance: 0).updating($touched) { _, touched, _ in touched = true }.onEnded { drag in
                if Date().timeIntervalSince(since) < 0.8, hypot(drag.translation.width, drag.translation.height) < 16 { model.openMenu() }
            })
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("Menü")
            .accessibilityAddTraits(.isButton)
            .accessibilityAction { model.openMenu() }
    }
}

/// Everything the game needs, in one row beside the menu. Large, because a careless push shifts the phone.
struct ControlsView: View {
    let model: AppModel
    @Environment(\.openURL) private var openURL

    var body: some View {
        Rows {
            if model.trouble != nil, !model.isDemo, AVCaptureDevice.authorizationStatus(for: .video) == .denied {
                Button("Einstellungen öffnen") { openURL(URL(string: UIApplication.openSettingsURLString)!) }.buttonStyle(RoomButton(main: true, large: true))
            } else if model.phase == .corners {
                if model.corners.field != nil {
                    Button("Passt") { model.placeSheet() }.buttonStyle(RoomButton(main: true, large: true)).disabled(!model.canPlace)
                    if model.corners.canTurn {
                        Button("Andere Kante") { model.corners.turnFront() }.accessibilityHint("Vorn ist dann eine andere Seite des Felds")
                    }
                }
                if model.corners.still != nil { Button("Neu suchen") { model.searchSheet() } }
                // A waiting round needs the field it was laid in
                if model.corners.kept == nil, model.corners.still == nil {
                    Choice(label: "Ecken des Felds", options: [.init(value: FieldKind.table, name: "Hütchen"), .init(value: .paper, name: "Papier")],
                           selection: model.corners.kind) { model.choose($0) }
                }
            } else {
                // Laying the pattern goes on, whatever the app thinks of the field
                if model.asksForSheet, model.phase != .pattern { // the rest is in the menu
                    Button("Neu ausrichten") { model.searchSheet() }.buttonStyle(RoomButton(main: true, large: true))
                } else {
                    if model.asksIfEmpty { Button("Ist leer") { model.trustEmpty() }.accessibilityHint("Was die App dort sieht, gehört zum Tisch") }
                    if model.phase == .pattern {
                        Button("Merken") { model.tap() }.buttonStyle(RoomButton(main: true, large: true)).disabled(!model.canTap)
                        if model.asksForSheet { Button("Neu ausrichten") { model.searchSheet() } }
                    }
                    if model.phase == .rebuild, model.now.verdict != nil {
                        Button("Noch mal") { model.tap() }.disabled(!model.canRepeat || model.playing != nil).accessibilityHint("Spielt das letzte Urteil noch einmal")
                    }
                    // While the table is cleared a careless push would cost the round that has just begun. The menu has it, too.
                    if model.phase != .clearing, model.canStartPattern { Button("Neues Muster") { model.newPattern() } }
                }
            }
        }
        .buttonStyle(RoomButton(large: true))
        .frame(maxWidth: .infinity, minHeight: 56, alignment: .topLeading)
    }
}
