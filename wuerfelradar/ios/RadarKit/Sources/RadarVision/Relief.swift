// What the LiDAR sees above the sheet. It is too coarse for pieces, but a hand stands out clearly.

import Foundation
import RadarTypes

struct Relief {
    /// One reliable depth pixel
    struct Point {
        /// Nearest pixel of the working image
        var column, row: Int
        /// Sheet coordinates of what is seen there, cm
        var at: V
        /// Where the same line of sight would meet the sheet, cm; nil if it misses it
        var hidden: Vec2?
    }

    private(set) var points: [Point] = []
    /// Enough reliable values on the sheet to trust that a hand would be noticed
    let usable: Bool

    init(_ depth: DepthMap, _ view: SheetView) {
        let w = view.sheet.size.width, d = view.sheet.size.depth
        let kx = Double(view.camera.width) / Double(max(1, depth.width)), ky = Double(view.camera.height) / Double(max(1, depth.height))
        let known = depth.confidence.count == depth.metres.count
        var all = 0, good = 0
        guard depth.width > 0, depth.height > 0, depth.metres.count == depth.width * depth.height else { usable = false; return }
        for y in 0..<depth.height { for x in 0..<depth.width {
            let p = Vec2((Double(x) + 0.5) * kx - 0.5, (Double(y) + 0.5) * ky - 0.5)
            let s = view.toSheet(p).flatMap { $0.x >= 0 && $0.y >= 0 && $0.x < w && $0.y < d ? $0 : nil }
            if s != nil { all += 1 }
            let i = y * depth.width + x, m = Double(depth.metres[i])
            guard m.isFinite, m > 0, !known || depth.confidence[i] > 0 else { continue }
            if s != nil { good += 1 }
            points.append(Point(column: Int(p.x.rounded()), row: Int(p.y.rounded()), at: view.point(p, depth: m), hidden: s))
        } }
        usable = all >= 100 && good * 2 >= all
    }

    /// Something high is over the sheet, or between camera and sheet and hides it. Counted in cells of 1 cm that hang together,
    /// so the tops of several pawns do not add up to a hand.
    func raised(_ settings: Settings, _ size: SheetSize) -> Bool { covers(settings.handHeight, of: size) >= settings.handArea }

    /// Largest connected area with something higher than `high` cm over it or before it, cm²
    func covers(_ high: Double, of size: SheetSize) -> Double {
        let cols = Int(size.width.rounded(.up)), rows = Int(size.depth.rounded(.up))
        var over = [Int](repeating: 0, count: cols * rows), behind = over
        for p in points where p.at.z > high {
            if p.at.x >= 0, p.at.y >= 0, p.at.x < size.width, p.at.y < size.depth { over[Int(p.at.y) * cols + Int(p.at.x)] += 1 }
            if let h = p.hidden { behind[Int(h.y) * cols + Int(h.x)] += 1 }
        }
        return max(largest(over, cols, rows), largest(behind, cols, rows))
    }

    private func largest(_ cells: [Int], _ cols: Int, _ rows: Int) -> Double {
        var open = cells.map { $0 >= 2 }, most = 0
        for start in open.indices where open[start] {
            var stack = [start], n = 0
            open[start] = false
            while let k = stack.popLast() {
                n += 1
                let x = k % cols, y = k / cols
                for yy in max(0, y - 1)...min(rows - 1, y + 1) { for xx in max(0, x - 1)...min(cols - 1, x + 1) where open[yy * cols + xx] {
                    open[yy * cols + xx] = false
                    stack.append(yy * cols + xx)
                } }
            }
            most = max(most, n)
        }
        return Double(most)
    }

    /// Height above the sheet in cm that the share `part` of the points inside stays below; nil with too few points
    func height(_ part: Double, inside: (_ column: Int, _ row: Int) -> Bool) -> Double? {
        let z = points.filter { inside($0.column, $0.row) }.map(\.at.z).sorted()
        return z.count < 3 ? nil : z[Int((part * Double(z.count - 1)).rounded())]
    }
}
