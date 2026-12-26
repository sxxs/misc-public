import Foundation
import RadarTypes

/// One frame of the camera, seen by the game
public struct FrameEyes: Eyes, Sendable {
    public let image: PixelImage
    public let depth: DepthMap?
    public let view: SheetView
    /// nil: a sheet of A4 as in version 0.2
    public let field: Field?
    public let ground: TableLook?

    /// The image must have the size that the camera pose of the view speaks of
    /// `field` and `look` are for the bare table; its frame has to be the sheet of the view. A sheet of paper of another
    /// size needs only its view.
    public init(image: PixelImage, depth: DepthMap?, view: SheetView, field: Field? = nil, look: TableLook? = nil) {
        precondition(image.width == view.camera.width && image.height == view.camera.height, "pose and picture differ in size")
        self.image = image; self.depth = depth; self.view = view; self.field = field; ground = look
    }

    /// The field if it is the bare table
    private var table: Field? { field?.kind == .table && field?.marks.count == 4 ? field : nil }

    public func look(colors: [LearnedColor]?, settings: Settings) -> Sight {
        let relief = depth.map { Relief($0, view) }, usable = relief?.usable == true ? relief : nil
        if let table { return detectOnTable(image, view, table, ground, usable, colors, settings) }
        return detect(image, view, usable, colors, settings)
    }

    /// Fine cells, cm. Every value of the sample is a mean over `window` of them, one value every `every`.
    private static let fine = 0.25, window = 10, every = 2, rim = 0.5

    /// Brightness divided by its mean, row by row from front left, one value every 0.5 cm, NaN where the picture ends.
    /// The patches are 2.5 cm wide: when the phone shakes, the image of the top of a die moves against the sheet, and a
    /// sharp edge in a small patch would pass for motion. Measured in ray traced pictures with the default thresholds:
    /// 3 mm of shake are rest, a small die pushed by 7 mm is motion.
    public func sample() -> [Float] {
        let size = view.sheet.size, step = Self.fine
        let cols = Int((size.width - 2 * Self.rim) / step), rows = Int((size.depth - 2 * Self.rim) / step)
        let W = image.width, H = image.height
        var cells = [Float](repeating: .nan, count: cols * rows)
        // On the bare table whatever happens outside the outline is none of the game's business
        let outline = table.map { Outline($0.outline) }, beyond: Float = -1
        image.pixels.withUnsafeBufferPointer { px in
            @inline(__always) func bright(_ i: Int) -> Double { Double(Int(px[i]) + 2 * Int(px[i + 1]) + Int(px[i + 2])) }
            for r in 0..<rows { for c in 0..<cols {
                let x = Self.rim + Double(c) * step, y = Self.rim + Double(r) * step
                if let outline, outline.inner(x + step / 2, y + step / 2) < 0 { cells[r * cols + c] = beyond; continue }
                guard let a = view.toImage(x, y), let b = view.toImage(x + step, y), let d = view.toImage(x, y + step) else { continue }
                // Within a cell the projection is as good as linear
                let bx = b.x - a.x, by = b.y - a.y, dx = d.x - a.x, dy = d.y - a.y
                let m = min(16, max(1, Int((max(abs(bx), abs(by)) / 2).rounded(.up)))), n = min(16, max(1, Int((max(abs(dx), abs(dy)) / 2).rounded(.up))))
                var sum = 0.0, whole = true
                for i in 0..<m { for j in 0..<n {
                    let s = (Double(i) + 0.5) / Double(m), t = (Double(j) + 0.5) / Double(n)
                    let u = a.x + s * bx + t * dx, v = a.y + s * by + t * dy
                    guard u >= 0, v >= 0, u < Double(W - 1), v < Double(H - 1) else { whole = false; continue }
                    let iu = Int(u), iv = Int(v), fu = u - Double(iu), fv = v - Double(iv), k = (iv * W + iu) * 4
                    sum += (bright(k) * (1 - fu) + bright(k + 4) * fu) * (1 - fv) + (bright(k + 4 * W) * (1 - fu) + bright(k + 4 * W + 4) * fu) * fv
                } }
                if whole { cells[r * cols + c] = Float(sum / Double(m * n)) }
            } }
        }
        var out: [Float] = []
        for r in stride(from: 0, through: rows - Self.window, by: Self.every) { for c in stride(from: 0, through: cols - Self.window, by: Self.every) {
            var sum: Float = 0, n: Float = 0
            for i in r..<(r + Self.window) { for j in c..<(c + Self.window) where cells[i * cols + j] != beyond { sum += cells[i * cols + j]; n += 1 } }
            let whole = Float(Self.window * Self.window)
            out.append(n == whole ? sum : n >= whole / 2 ? sum * whole / n : .nan)
        } }
        let seen = out.filter { !$0.isNaN }, mean = seen.reduce(0, +) / Float(max(1, seen.count))
        return mean > 0 ? out.map { $0 / mean } : out.map { _ in .nan }
    }

    /// Looks for the edges of the paper near their projected place. A sheet pushed along one axis leaves two edges on
    /// their own line, so both directions need an answer: `.infinity` where the picture shows the place of an edge but no
    /// edge (the sheet lies farther off than the search reaches, or the table looks like paper), nil if one direction
    /// cannot be seen.
    ///
    /// On the bare table: how far the marks lie from their places. Two of them in place are enough for 0.
    public func drift() -> Double? {
        if let table { return MarkCheck(image, view, table, ground, Settings()).drift(table) }
        let sides = (0..<4).map(off)
        // Opposite edges of a stiff sheet are off by the same amount, so the better one counts
        func either(_ a: Double?, _ b: Double?) -> Double? { a.flatMap { a in b.map { min(a, $0) } ?? a } ?? b }
        guard let y = either(sides[0], sides[2]), let x = either(sides[1], sides[3]) else { return nil }
        return max(x, y)
    }

    /// The same for one side, counted from the front one to the right
    private func off(_ i: Int) -> Double? {
        let size = view.sheet.size, c = view.corners
        guard let a = c[i], let b = c[(i + 1) % 4] else { return nil }
        let mid = Vec2((a.x + b.x) / 2, (a.y + b.y) / 2)
        guard let m = view.toSheet(mid) else { return nil }
        // Close to the rim of the picture there is only room for the shorter search
        for cm in [2.5, 1.2] {
            let away = view.toImage(m.x + [0, cm, 0, -cm][i], m.y + [-cm, 0, cm, 0][i])
            let reach = away.map { ((($0.x - mid.x) * ($0.x - mid.x)) + (($0.y - mid.y) * ($0.y - mid.y))).squareRoot() } ?? 40
            switch searchEdge(a, b, image, reach: min(40, max(8, reach))) {
            case .unseen: continue
            case .missing: return .infinity
            case .found(let edge):
                // At both ends of what is seen: the middle of an edge stays in place when the sheet turns
                return [edge.points.first, edge.points.last].compactMap { $0.flatMap(view.toSheet) }
                    .map { p in abs([p.y, p.x - size.width, p.y - size.depth, p.x][i]) }.max()
            }
        }
        return nil
    }
}
