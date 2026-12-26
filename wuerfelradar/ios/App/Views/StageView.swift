import RadarGame
import RadarTypes
import RadarVision
import SwiftUI

/// The live picture with everything drawn on it. While playing the whole picture is the button, and PlayView takes the
/// taps beside it.
struct StageView: View {
    let model: AppModel

    var body: some View {
        GeometryReader { space in
            let mapping = PictureMapping(imageWidth: model.pictureSize.width, imageHeight: model.pictureSize.height,
                                         viewWidth: space.size.width, viewHeight: space.size.height, quarterTurns: model.quarterTurns)
            ZStack {
                if let source = model.source { Preview(source: source) }
                if model.phase == .corners {
                    CornerEditor(model: model, mapping: mapping).id(fresh)
                } else {
                    SheetOverlay(model: model, mapping: mapping).id(fresh)
                    StageButton(model: model, frame: mapping.frame)
                }
            }
        }
        .clipped()
    }

    private var fresh: Int {
        #if DEBUG
        Snapshots.round.count
        #else
        0
        #endif
    }
}

private struct StageButton: View {
    let model: AppModel
    let frame: CGRect

    var body: some View {
        Button { model.tap() } label: { Color.clear.contentShape(Rectangle()) }
            .buttonStyle(Pressed(frame: frame, waiting: model.canTap, asked: model.phase == .pattern))
            .disabled(!model.canTap)
            .accessibilityLabel(model.phase == .clearing ? "Muster noch einmal merken" : "Muster merken")
    }

    private struct Pressed: ButtonStyle {
        let frame: CGRect
        let waiting: Bool
        /// The tap is the next step, not only possible
        let asked: Bool
        @Environment(\.calm) private var still
        @State private var bright = false

        func makeBody(configuration: Configuration) -> some View {
            ZStack {
                configuration.label
                // The frame says: this is the button now
                RoundedRectangle(cornerRadius: 10)
                    .strokeBorder(Theme.paper, lineWidth: configuration.isPressed ? 10 : 3)
                    .opacity(configuration.isPressed ? 1 : !waiting ? 0 : !asked ? 0.4 : bright || still ? 0.95 : 0.4)
                    .frame(width: max(0, frame.width - 12), height: max(0, frame.height - 12))
                    .position(x: frame.midX, y: frame.midY)
                    .animation(.easeOut(duration: 0.15), value: configuration.isPressed)
                    .animation(still ? nil : .easeInOut(duration: 1.1).repeatForever(autoreverses: true), value: bright)
                    .animation(.easeOut(duration: 0.3), value: waiting)
                    .animation(.easeOut(duration: 0.3), value: asked)
            }
            .onAppear { bright = true }
        }
    }
}

private struct Preview: UIViewRepresentable {
    let source: FrameSource

    func makeUIView(context: Context) -> UIView {
        let view = source.makePreview()
        view.isUserInteractionEnabled = false
        view.isAccessibilityElement = false
        return view
    }

    func updateUIView(_ view: UIView, context: Context) {}
}
