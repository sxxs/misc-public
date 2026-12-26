import RadarTypes
import SwiftUI

/// A dark room with one lit thing in it: the sheet. Colour is reserved for the pieces, everything else is paper,
/// ink and the green of the screen.
enum Theme {
    static let room = Color(red: 0.027, green: 0.055, blue: 0.067)
    static let paper = Color(red: 0.961, green: 0.949, blue: 0.914)
    static let ink = Color(red: 0.043, green: 0.078, blue: 0.090)
    /// The sweep as seen on white paper
    static let sea = Color(red: 0.02, green: 0.46, blue: 0.44)
    /// The same on dark ground
    static let glow = Color(red: 0.561, green: 0.890, blue: 0.816)
    /// The table in the light of the lamp
    static let wood = Color(red: 0.56, green: 0.40, blue: 0.27)
    static let amber = Color(red: 1.0, green: 0.71, blue: 0.33)

    /// Widest column of text and controls, points
    static let column: CGFloat = 560

    static func title(_ size: CGFloat) -> Font { .system(size: size, weight: .heavy).width(.condensed) }
}

extension EnvironmentValues {
    /// Nothing may move by itself
    var calm: Bool { accessibilityReduceMotion || Launch.calm }
}

extension PieceColor {
    var paint: Color {
        switch self {
        case .rot: Color(red: 0.93, green: 0.20, blue: 0.16)
        case .gelb: Color(red: 1.0, green: 0.78, blue: 0.0)
        case .gruen: Color(red: 0.10, green: 0.66, blue: 0.30)
        case .blau: Color(red: 0.16, green: 0.45, blue: 0.95)
        }
    }
}

extension View {
    /// Without the veil that newer systems lay over the end of a scrolling text
    @ViewBuilder func plainEdges() -> some View {
        if #available(iOS 26, *) { scrollEdgeEffectHidden() } else { self }
    }
}

/// A strip of paper for what comes next, an outline for everything else
struct RoomButton: ButtonStyle {
    var main = false
    /// Without an outline, for what is needed rarely
    var quiet = false
    /// For the running game: easy to hit without a push
    var large = false
    @Environment(\.isEnabled) private var enabled

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(main ? .headline : .subheadline.weight(.medium))
            .lineLimit(1)
            .minimumScaleFactor(0.6)
            .padding(.horizontal, main ? 20 : quiet ? 8 : large ? 11 : 13)
            .frame(minWidth: large ? 72 : 44, minHeight: large ? 56 : main ? 52 : 44)
            .foregroundStyle(main ? Theme.ink : Theme.paper.opacity(quiet ? 0.8 : 1))
            .background {
                let shape = RoundedRectangle(cornerRadius: 5)
                if main { shape.fill(Theme.paper) } else if !quiet { shape.strokeBorder(Theme.paper.opacity(0.28)) }
            }
            .contentShape(Rectangle())
            .opacity(enabled ? (configuration.isPressed ? 0.6 : 1) : 0.35)
    }
}

/// Puts its children side by side and starts a new row when one does not fit
struct Rows: Layout {
    var spacing: CGFloat = 8

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let rows = split(proposal.width ?? .infinity, subviews)
        return CGSize(width: proposal.width ?? rows.map(\.width).max() ?? 0,
                      height: rows.map(\.height).reduce(0, +) + spacing * CGFloat(max(0, rows.count - 1)))
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        var y = bounds.minY
        for row in split(bounds.width, subviews) {
            var x = bounds.minX
            for i in row.members {
                let size = fit(subviews[i], bounds.width)
                subviews[i].place(at: CGPoint(x: x, y: y + (row.height - size.height) / 2), proposal: ProposedViewSize(size))
                x += size.width + spacing
            }
            y += row.height + spacing
        }
    }

    private func fit(_ view: LayoutSubview, _ width: CGFloat) -> CGSize {
        let ideal = view.sizeThatFits(.unspecified)
        return ideal.width <= width ? ideal : view.sizeThatFits(ProposedViewSize(width: width, height: nil))
    }

    private func split(_ width: CGFloat, _ subviews: Subviews) -> [(members: [Int], width: CGFloat, height: CGFloat)] {
        var rows: [(members: [Int], width: CGFloat, height: CGFloat)] = []
        for i in subviews.indices {
            let size = fit(subviews[i], width)
            if let last = rows.last, last.width + spacing + size.width <= width {
                rows[rows.count - 1] = (last.members + [i], last.width + spacing + size.width, max(last.height, size.height))
            } else {
                rows.append(([i], size.width, size.height))
            }
        }
        return rows
    }
}
