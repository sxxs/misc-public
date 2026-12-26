import AVFoundation
import RadarGame
import SwiftUI

struct RootView: View {
    let model: AppModel
    @Environment(\.scenePhase) private var scene

    var body: some View {
        ZStack {
            Theme.room.ignoresSafeArea()
            switch model.screen {
            case .start: StartView(model: model)
            case .play: PlayView(model: model)
            }
        }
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
        .task {
            #if targetEnvironment(macCatalyst)
            await MacWindow.prepare()
            #endif
            #if DEBUG
            if let folder = Launch.snapshots {
                Snapshots.watch(model, seconds: 60 + 45 * Double(Launch.rounds))
                await Snapshots.take("00-start", folder)
            }
            #endif
            if Launch.demo { model.start(demo: true) }
        }
    }

    /// Nobody touches the phone while playing, it must not go to sleep
    private func keepAwake() {
        UIApplication.shared.isIdleTimerDisabled = model.screen == .play && scene != .background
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
            let x = box.minX + width + pad, head = min(height(1, side), box.height * (diagnosis ? 0.3 : 0.75))
            put(1, CGRect(x: x, y: box.minY + (diagnosis ? 4 : pad), width: side, height: head))
            if diagnosis {
                put(2, CGRect(x: x, y: box.maxY + 4000, width: side, height: 0))
                put(3, CGRect(x: x, y: box.minY + head + 12, width: side, height: box.height - head - 12))
            } else {
                let foot = height(2, side)
                put(2, CGRect(x: x, y: box.maxY - foot - 8, width: side, height: foot))
            }
        } else {
            let inner = box.width - 2 * pad, head = min(height(1, inner), box.height * 0.5)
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
        let words = Self.words(model), compact = model.showsDiagnosis
        VStack(alignment: .leading, spacing: 6) {
            if !compact {
                HStack(spacing: 8) {
                    Steps(current: step)
                    Spacer(minLength: 0)
                    if model.isDemo { Button("Demo beenden") { model.leave() } }
                    Button { model.showsDiagnosis = true } label: { Image(systemName: "gauge.with.dots.needle.33percent") }
                        .accessibilityLabel("Diagnose")
                }
                .buttonStyle(RoomButton(quiet: true))
            }
            Text(words.title)
                .font(Theme.title(compact ? small : large))
                .lineLimit(upright || compact ? 1 : 3)
                .minimumScaleFactor(0.5)
                .accessibilityAddTraits(.isHeader)
                .frame(minHeight: (compact ? small : large) * 1.19, alignment: .leading)
            if !compact {
                // At least as high as three lines, so that the picture stays where it is when the words change
                ZStack(alignment: .topLeading) {
                    Text("\n\n").hidden().accessibilityHidden(true)
                    Text(words.hint)
                        .foregroundStyle(words.alarm ? Theme.amber : Theme.paper.opacity(0.78))
                        .minimumScaleFactor(0.75)
                }
                .font(.body)
            }
        }
        .frame(maxWidth: .infinity, alignment: .topLeading)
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

private struct Steps: View {
    let current: Int
    private static let names = ["Blatt", "Farben", "Muster", "Nachbauen"]

    var body: some View {
        HStack(spacing: 9) {
            ForEach(0..<4, id: \.self) { i in
                Circle()
                    .fill(i <= current ? Theme.paper.opacity(i == current ? 1 : 0.45) : .clear)
                    .strokeBorder(Theme.paper.opacity(i > current ? 0.45 : 0), lineWidth: 1.5)
                    .frame(width: i == current ? 13 : 9, height: i == current ? 13 : 9)
            }
        }
        .frame(height: 13)
        .animation(.easeOut(duration: 0.25), value: current)
        .accessibilityElement()
        .accessibilityLabel("Schritt \(current + 1) von 4: \(Self.names[current])")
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
                    Button(model.corners.isLandscape ? "Doch hochkant" : "Doch quer") { model.corners.turnSheet() }
                        .accessibilityHint("Das Blatt liegt anders herum, als das Gitter zeigt")
                }
                if model.corners.still != nil { Button("Neu suchen") { model.searchSheet() } }
            } else {
                if model.phase == .rebuild { Button("Neues Muster") { model.newPattern() }.buttonStyle(RoomButton(main: true)) }
                Button("Ecken neu") { model.searchSheet() }
                if model.learnedColors, model.phase != .rebuild { Button("Farben neu") { model.learnAgain() } }
            }
        }
        .buttonStyle(RoomButton())
        .frame(maxWidth: .infinity, minHeight: 52, alignment: .leading)
    }
}
