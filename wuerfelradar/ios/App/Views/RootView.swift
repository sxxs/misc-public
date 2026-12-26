import AVFoundation
import RadarGame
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
            RoomLayout(aspect: aspect, diagnosis: model.showsDiagnosis) {
                StageView(model: model)
                HeaderView(model: model, upright: space.size.width <= space.size.height)
                ControlsView(model: model)
                if model.showsDiagnosis { DiagnosisView(model: model, inset: space.size.width <= space.size.height ? 16 : 0) }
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

/// Upright: words, picture, buttons. On its side: picture left, words and buttons beside it.
/// One layout for both, so that turning the phone does not build the picture anew.
struct RoomLayout: Layout {
    /// Width by height of the upright picture
    var aspect: CGFloat
    var diagnosis: Bool

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        proposal.replacingUnspecifiedDimensions(by: CGSize(width: 390, height: 844))
    }

    func placeSubviews(in box: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        func put(_ i: Int, _ frame: CGRect) {
            guard subviews.indices.contains(i) else { return }
            subviews[i].place(at: frame.origin, proposal: ProposedViewSize(CGSize(width: max(0, frame.width), height: max(0, frame.height))))
        }
        func height(_ i: Int, _ width: CGFloat) -> CGFloat { subviews[i].sizeThatFits(ProposedViewSize(width: width, height: nil)).height }
        let pad: CGFloat = 16

        if box.width > box.height {
            let side = min(box.width * 0.46, max(diagnosis ? 300 : 236, box.width - box.height * aspect - pad))
            let width = box.width - side - pad, tall = min(box.height, width / aspect)
            put(0, CGRect(x: box.minX + (width - tall * aspect) / 2, y: box.midY - tall / 2, width: tall * aspect, height: tall))
            let x = box.minX + width + pad, edge: CGFloat = 8
            let foot = diagnosis ? 0 : height(2, side - edge)
            // The buttons go first, the words get smaller when there is not enough room above them
            let head = min(height(1, side - edge).rounded(.up), diagnosis ? box.height * 0.3 : box.height - pad - foot - 8 - 10)
            put(1, CGRect(x: x, y: box.minY + (diagnosis ? 4 : pad), width: side - edge, height: head))
            if diagnosis {
                put(2, CGRect(x: x, y: box.maxY + 4000, width: side, height: 0))
                put(3, CGRect(x: x, y: box.minY + head + 12, width: side - edge, height: box.height - head - 12))
            } else {
                put(2, CGRect(x: x, y: box.maxY - foot - 8, width: side - edge, height: foot))
            }
        } else {
            let inner = box.width - 2 * pad, head = min(height(1, inner).rounded(.up), box.height * 0.5)
            let foot = diagnosis ? 0 : height(2, inner)
            let room = box.height - head - foot - 4 - 12 - 8 - 8 // gaps: above, below the words, below the picture, below the buttons
            let picture = min(diagnosis ? box.height * 0.46 : room, box.width / aspect)
            let spare = max(0, diagnosis ? 0 : room - picture)
            put(1, CGRect(x: box.minX + pad, y: box.minY + 4, width: inner, height: head))
            let y = box.minY + 4 + head + 12 + spare * 0.4
            put(0, CGRect(x: box.midX - picture * aspect / 2, y: y, width: picture * aspect, height: picture))
            if diagnosis {
                put(2, CGRect(x: box.minX, y: box.maxY + 4000, width: inner, height: 0))
                put(3, CGRect(x: box.minX, y: y + picture + 4, width: box.width, height: box.maxY - y - picture - 4))
            } else {
                put(2, CGRect(x: box.minX + pad, y: box.maxY - foot - 8, width: inner, height: foot))
            }
        }
    }
}

struct HeaderView: View {
    let model: AppModel
    var upright = true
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
            case .limited(let text), .unavailable(let text): return ("Wo liegt das Blatt?", text, true)
            }
        }
        return (model.corners.title, model.corners.hint, model.corners.problem != nil)
    }

    var body: some View {
        let compact = model.showsDiagnosis
        VStack(alignment: .leading, spacing: 6) {
            if !compact {
                HStack(spacing: 8) {
                    Dots(count: 4, current: step).accessibilityLabel("Schritt \(step + 1) von 4: \(["Blatt", "Farben", "Muster", "Nachbauen"][step])")
                    Spacer(minLength: 0)
                    if model.isDemo {
                        // Not worth squeezing the button
                        ViewThatFits(in: .horizontal) {
                            Text("Demo").font(.subheadline).foregroundStyle(Theme.paper.opacity(0.65)).fixedSize()
                            Color.clear.frame(width: 0, height: 0)
                        }
                    }
                    MenuButton(model: model).layoutPriority(1)
                }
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
    @GestureState private var touched = false
    @State private var since = Date.distantPast

    var body: some View {
        Label("Menü", systemImage: "line.3.horizontal")
            .font(.subheadline.weight(.medium))
            .lineLimit(1)
            .fixedSize()
            .padding(.horizontal, 13)
            .frame(minHeight: 44)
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

struct ControlsView: View {
    let model: AppModel
    @Environment(\.openURL) private var openURL

    var body: some View {
        Rows {
            if model.trouble != nil, !model.isDemo, AVCaptureDevice.authorizationStatus(for: .video) == .denied {
                Button("Einstellungen öffnen") { openURL(URL(string: UIApplication.openSettingsURLString)!) }.buttonStyle(RoomButton(main: true))
            } else if model.phase == .corners {
                if model.corners.fit != nil {
                    Button("Passt") { model.placeSheet() }.buttonStyle(RoomButton(main: true)).disabled(!model.canPlace)
                    if model.corners.asksForFront {
                        Button("Andere Kante") { model.corners.turnFront() }.accessibilityHint("Vorn ist die Kante gegenüber")
                    } else {
                        Button(model.corners.isLandscape ? "Hochkant" : "Quer") { model.corners.turnSheet() }
                            .accessibilityHint("Das Blatt liegt anders herum, als das Gitter zeigt")
                    }
                }
                if model.corners.still != nil { Button("Neu suchen") { model.searchSheet() } }
            } else {
                if model.asksForSheet {
                    Button("Blatt neu ausrichten") { model.searchSheet() }.buttonStyle(RoomButton(main: true))
                }
                if model.canStartPattern { Button("Neues Muster") { model.newPattern() } }
            }
        }
        .buttonStyle(RoomButton())
        .frame(maxWidth: .infinity, minHeight: 52, alignment: .leading)
    }
}
