// Colours of a bare table. Wood is as colourful as paint, so what counts is the distance from the colours this table has,
// measured in their own spread. Brightness is left out: grain, planks and shadows differ in it above all.

import Foundation
import RadarTypes

typealias Tint = SIMD2<Float>
typealias Light3 = SIMD3<Float>

/// 8 bit sRGB to linear light
let linearLight: [Float] = (0..<256).map { let c = Double($0) / 255; return Float(c <= 0.04045 ? c / 12.92 : pow((c + 0.055) / 1.055, 2.4)) }

/// Its logarithm, a little lifted so that the noise in nearly black channels does not count
private let lift: Float = 0.0015
private let logLight: [Float] = linearLight.map { log($0 + lift) }

/// The colour without the brightness: logarithms of green to red and of blue to green. Dimming the light leaves both as they
/// are, and a warmer lamp shifts all of them by the same amount. In a photograph of an oak table and in ray traced ones
/// yellow stands out from the wood twice as far as with a and b of Oklab. `bright` is the mean logarithm.
@inline(__always) private func tint(_ r: Float, _ g: Float, _ b: Float) -> (tint: Tint, bright: Float) { (Tint(g - r, b - g), (r + g + b) / 3) }
@inline(__always) func tint(_ r: UInt8, _ g: UInt8, _ b: UInt8, _ table: UnsafePointer<Float>) -> (tint: Tint, bright: Float) {
    tint(table[Int(r)], table[Int(g)], table[Int(b)])
}
func tint(_ c: Light3) -> (tint: Tint, bright: Float) { tint(log(max(0, c.x) + lift), log(max(0, c.y) + lift), log(max(0, c.z) + lift)) }
func withLogLight<R>(_ body: (UnsafePointer<Float>) -> R) -> R { logLight.withUnsafeBufferPointer { body($0.baseAddress!) } }

/// Middle and spread of the tints of a table
struct Ground: Codable, Equatable, Sendable {
    var middle: Tint
    /// Inverse of the covariance: aa, ab, bb
    var inverse: Light3

    /// The spread never counts as smaller than this: a plain table would make every speck of noise a colour
    private static let least = 0.04

    /// In nearly black pixels the noise of the camera decides about the tint, so they count less
    @inline(__always) func distance(_ t: Tint, from other: Tint, bright l: Float) -> Float {
        let d = t - other, q = inverse.x * d.x * d.x + 2 * inverse.y * d.x * d.y + inverse.z * d.y * d.y
        return max(0, q).squareRoot() * min(1, max(0, (l + 6) / 1.5))
    }

    /// The other tints of this table, for one that is half in a reflection has two or more: some cells that differ from the
    /// middle and from one another
    func palette(_ cells: [(tint: Tint, bright: Float)]) -> [Tint] {
        var out: [Tint] = []
        for c in cells where distance(c.tint, from: middle, bright: 0) > 2.5 && !out.contains(where: { distance(c.tint, from: $0, bright: 0) < 2 }) {
            out.append(c.tint)
            if out.count == 12 { break }
        }
        return out
    }

    /// Most of the samples have to be ground: starts at the densest spot and grows from there
    init?(_ samples: [(tint: Tint, bright: Float)]) {
        let good = samples.filter { $0.bright > -5 }
        guard good.count >= 200 else { return nil }
        let step: Float = 0.08
        var bins: [SIMD2<Int32>: Int] = [:]
        for s in good { bins[SIMD2<Int32>((s.tint / step).rounded(.down)), default: 0] += 1 }
        func full(_ b: SIMD2<Int32>) -> Int {
            var n = 0
            for i in -1...1 { for j in -1...1 { n += bins[b &+ SIMD2(Int32(i), Int32(j))] ?? 0 } }
            return n
        }
        // The order of a dictionary changes from run to run, so equal counts need a rule
        let start = bins.keys.max { (full($0), $0.x, $0.y) < (full($1), $1.x, $1.y) }!
        var mx = (Double(start.x) + 0.5) * Double(step), my = (Double(start.y) + 0.5) * Double(step)
        var xx = 0.01, xy = 0.0, yy = 0.03
        for _ in 0..<12 {
            let det = xx * yy - xy * xy
            guard det > 0 else { return nil }
            var n = 0.0, sx = 0.0, sy = 0.0, sxx = 0.0, sxy = 0.0, syy = 0.0
            for s in good {
                let x = Double(s.tint.x) - mx, y = Double(s.tint.y) - my
                if (yy * x * x - 2 * xy * x * y + xx * y * y) / det > 9 { continue }
                n += 1; sx += x; sy += y; sxx += x * x; sxy += x * y; syy += y * y
            }
            guard n > 100 else { return nil }
            sx /= n; sy /= n
            mx += sx; my += sy
            xx = sxx / n - sx * sx + Self.least * Self.least; yy = syy / n - sy * sy + Self.least * Self.least; xy = sxy / n - sx * sy
        }
        let det = xx * yy - xy * xy
        guard det > 0 else { return nil }
        middle = Tint(Float(mx), Float(my))
        inverse = Light3(Float(yy / det), Float(-xy / det), Float(xx / det))
    }
}

/// Colours of the table cell by cell
struct Cells: Equatable, Sendable {
    /// Lower left corner and width of a cell, cm
    let x0, y0, cell: Double
    let cols, rows: Int
    /// Mean linear light; negative where nothing is known
    var light: [Light3]

    init(x0: Double, y0: Double, cell: Double, cols: Int, rows: Int) {
        self.x0 = x0; self.y0 = y0; self.cell = cell; self.cols = cols; self.rows = rows
        light = [Light3](repeating: Light3(repeating: -1), count: cols * rows)
    }

    @inline(__always) func index(_ x: Double, _ y: Double) -> Int? {
        let c = Int(((x - x0) / cell).rounded(.down)), r = Int(((y - y0) / cell).rounded(.down))
        return c >= 0 && r >= 0 && c < cols && r < rows ? r * cols + c : nil
    }

    /// The same, and the cell at the rim for a place outside
    @inline(__always) func nearest(_ x: Double, _ y: Double) -> Int {
        let c = min(Double(cols - 1), max(0, (x - x0) / cell)), r = min(Double(rows - 1), max(0, (y - y0) / cell))
        return Int(r) * cols + Int(c)
    }

    /// Unknown cells take the mean of their known neighbours, again and again
    func filled() -> Cells {
        var out = self
        var open = light.indices.filter { light[$0].x < 0 }
        guard open.count < light.count else { return self }
        while !open.isEmpty {
            let old = out.light
            open = open.filter { k in
                let x = k % cols, y = k / cols
                var sum = Light3.zero, n: Float = 0
                for yy in max(0, y - 1)...min(rows - 1, y + 1) { for xx in max(0, x - 1)...min(cols - 1, x + 1) where old[yy * cols + xx].x >= 0 {
                    sum += old[yy * cols + xx]; n += 1
                } }
                if n > 0 { out.light[k] = sum / n }
                return n == 0
            }
        }
        return out
    }

    /// Every cell becomes the median of its surroundings, about 9 cells wide. That leaves out what is as small as a piece.
    func withoutPieces() -> Cells {
        var out = self
        for y in 0..<rows { for x in 0..<cols {
            var r: [Float] = [], g: [Float] = [], b: [Float] = []
            for j in stride(from: -4, through: 4, by: 2) { for i in stride(from: -4, through: 4, by: 2) {
                let xx = x + i, yy = y + j
                guard xx >= 0, yy >= 0, xx < cols, yy < rows, case let c = light[yy * cols + xx], c.x >= 0 else { continue }
                r.append(c.x); g.append(c.y); b.append(c.z)
            } }
            if r.isEmpty { continue }
            r.sort(); g.sort(); b.sort()
            out.light[y * cols + x] = Light3(r[r.count / 2], g[g.count / 2], b[b.count / 2])
        } }
        return out
    }
}

/// What the empty field looks like on a bare table, learned from some pictures. A fixed reflection, a knot or a stain
/// belongs to it and is no piece later. The marks may stand there already.
public struct TableLook: Codable, Equatable, Sendable {
    public private(set) var pictures = 0
    private let size: SheetSize
    private var ground: Ground?
    /// Linear light, three values per cell; negative where the pictures showed nothing
    private var light: [Float]
    private var seen: [Int]

    /// Pieces at the rim reach beyond it in the picture, most of all at the back, cm
    private static let rim = 3.0, behind = 9.0

    public init(field: Field) {
        size = field.sheet.size
        let empty = Self.cells(size)
        light = [Float](repeating: -1, count: 3 * empty.light.count)
        seen = [Int](repeating: 0, count: empty.light.count)
    }

    /// Enough pictures to be used
    public var ready: Bool { pictures >= 3 && ground != nil }

    private static func cells(_ size: SheetSize) -> Cells {
        Cells(x0: -rim, y0: -rim, cell: 1, cols: Int((size.width + 2 * rim).rounded(.up)), rows: Int((size.depth + rim + behind).rounded(.up)))
    }

    /// Takes one more picture of the empty field into the mean. A picture with too little of the table changes nothing.
    public mutating func add(_ image: PixelImage, view: SheetView, field: Field) {
        guard field.sheet.size == size, image.width == view.camera.width, image.height == view.camera.height else { return }
        var cells = Self.cells(size)
        guard let new = cells.learn(image, view, leavingOut: field.marks.map(\.at)) else { return }
        for (k, c) in cells.light.enumerated() where c.x >= 0 {
            let n = Float(seen[k])
            for j in 0..<3 { light[3 * k + j] = ((n > 0 ? light[3 * k + j] * n : 0) + c[j]) / (n + 1) }
            seen[k] += 1
        }
        pictures += 1
        // The tint hardly changes between pictures of the same table; the newest one has the present light
        ground = new
    }

    /// For the detection: the ground and what every spot looks like
    func reference() -> (ground: Ground, cells: Cells)? {
        guard let ground, pictures > 0 else { return nil }
        var cells = Self.cells(size)
        guard light.count == 3 * cells.light.count else { return nil }
        for k in cells.light.indices { cells.light[k] = Light3(light[3 * k], light[3 * k + 1], light[3 * k + 2]) }
        return (ground, cells.filled())
    }

    /// The same from a single picture that may show pieces, when nothing has been learned
    static func guess(_ image: PixelImage, _ view: SheetView) -> (ground: Ground, cells: Cells)? {
        var cells = Self.cells(view.sheet.size)
        guard let ground = cells.learn(image, view, leavingOut: []) else { return nil }
        return (ground, cells.withoutPieces().filled())
    }
}

extension Cells {
    /// Fills the cells with the mean colour the picture shows there and returns the tints of the table.
    /// Marks hide what lies behind them; those pixels are left out. Nothing beyond `far` cm from the lens counts.
    mutating func learn(_ image: PixelImage, _ view: SheetView, leavingOut marks: [Vec2], far: Double = .infinity) -> Ground? {
        let cam = view.cameraOnSheet, t = view.toPlane, step = 2
        var sum = [SIMD4<Float>](repeating: .zero, count: light.count), samples: [(tint: Tint, bright: Float)] = []
        guard cam.z > 0 else { return nil }
        samples.reserveCapacity(image.width * image.height / 36)
        let hidden = marks.map { m -> (dx: Double, dy: Double, from: Double, to: Double) in
            let dx = m.x - cam.x, dy = m.y - cam.y, r = max(1e-6, (dx * dx + dy * dy).squareRoot())
            return (dx / r, dy / r, r - 1.5, (r + 1.2) * cam.z / max(1, cam.z - 3.5))
        }
        image.pixels.withUnsafeBufferPointer { px in withLogLight { logs in
            for y in stride(from: 0, to: image.height, by: step) { for x in stride(from: 0, to: image.width, by: step) {
                let h = t.apply(Double(x), Double(y))
                if h.z <= 1e-9 { continue }
                let u = h.x / h.z, v = h.y / h.z
                guard let k = index(u, v) else { continue }
                let dx = u - cam.x, dy = v - cam.y
                if far < .infinity, dx * dx + dy * dy > far * far { continue }
                if hidden.contains(where: { m in
                    let along = dx * m.dx + dy * m.dy
                    return along > m.from && along < m.to && abs(dx * m.dy - dy * m.dx) < 1.5 * max(1, along / max(1, m.from))
                }) { continue }
                let i = (y * image.width + x) * 4, c = Light3(linearLight[Int(px[i])], linearLight[Int(px[i + 1])], linearLight[Int(px[i + 2])])
                sum[k] += SIMD4(c, 1)
                if (x / step + y / step) % 5 == 0 { samples.append(tint(px[i], px[i + 1], px[i + 2], logs)) }
            } }
        } }
        for k in sum.indices where sum[k].w >= 3 { light[k] = Light3(sum[k].x, sum[k].y, sum[k].z) / sum[k].w }
        return Ground(samples)
    }
}
