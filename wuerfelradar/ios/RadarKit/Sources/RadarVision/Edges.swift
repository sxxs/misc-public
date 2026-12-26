// Edges of the paper with subpixel precision: for better corners when the sheet is set, and to notice later that
// sheet or tracking have moved.

import Foundation
import RadarTypes

struct Edge {
    /// A point on the edge and its direction
    var at, along: Vec2
    /// Points where the edge was seen
    var points: [Vec2]
}

private enum Look {
    static let samples = 40
    /// Mean of so many px on both sides of the edge
    static let wide = 3
    /// Difference between paper and table: levels, and share of the brighter side
    static let contrast = 12.0, relative = 0.1
    /// Distance from the common line, px
    static let tolerance = 1.2
    /// So many of the samples have to agree
    static let agree = 0.45
}

enum EdgeSearch {
    case found(Edge)
    /// Looked along most of the line, there is no clear and straight edge
    case missing
    /// Too little of the surroundings lies in the picture
    case unseen
}

func findEdge(_ a: Vec2, _ b: Vec2, _ image: PixelImage, reach: Double) -> Edge? {
    if case .found(let edge) = searchEdge(a, b, image, reach: reach) { edge } else { nil }
}

/// Looks for the paper edge near the line from a to b, at most `reach` px to both sides
func searchEdge(_ a: Vec2, _ b: Vec2, _ image: PixelImage, reach: Double) -> EdgeSearch {
    let long = ((b.x - a.x) * (b.x - a.x) + (b.y - a.y) * (b.y - a.y)).squareRoot()
    guard long > 20, long.isFinite, reach >= 1, image.width > 8, image.height > 8 else { return .unseen }
    let dx = (b.x - a.x) / long, dy = (b.y - a.y) / long, nx = -dy, ny = dx
    let R = Int(reach.rounded(.up)), W = Look.wide, count = 2 * (R + W) + 1
    var found: [(s: Double, o: Double, rising: Bool)] = [], tried = 0
    var row = [V](repeating: .zero, count: count)

    image.pixels.withUnsafeBufferPointer { px in
        func color(_ x: Double, _ y: Double) -> V {
            let ix = min(image.width - 2, Int(x)), iy = min(image.height - 2, Int(y)), fx = x - Double(ix), fy = y - Double(iy)
            func at(_ x: Int, _ y: Int) -> V { let i = (y * image.width + x) * 4; return V(Double(px[i]), Double(px[i + 1]), Double(px[i + 2])) }
            return (at(ix, iy) * (1 - fx) + at(ix + 1, iy) * fx) * (1 - fy) + (at(ix, iy + 1) * (1 - fx) + at(ix + 1, iy + 1) * fx) * fy
        }
        for i in 0..<Look.samples {
            let s = long * (0.04 + 0.92 * (Double(i) + 0.5) / Double(Look.samples))
            let cx = a.x + s * dx, cy = a.y + s * dy, far = Double(R + W) + 1
            guard cx - far * abs(nx) - 1 >= 0, cy - far * abs(ny) - 1 >= 0,
                  cx + far * abs(nx) + 1 <= Double(image.width - 1), cy + far * abs(ny) + 1 <= Double(image.height - 1) else { continue }
            tried += 1
            for k in 0..<count {
                let o = Double(k - R - W), x = cx + o * nx, y = cy + o * ny
                row[k] = (color(x - dx, y - dy) + color(x, y) + color(x + dx, y + dy)) / 3
            }
            // Step between the means on both sides, per channel: a pale wooden table differs from paper in blue only
            func step(_ k: Int) -> (diff: V, bright: V) {
                var l = V.zero, r = V.zero
                for j in 1...W { l += row[k - j]; r += row[k + j] }
                return ((r - l) / Double(W), pointwiseMax(l, r) / Double(W))
            }
            var best = 0.0, bestK = -1, channel = 0
            for k in W...(count - 1 - W) {
                let (d, m) = step(k)
                for c in 0..<3 where abs(d[c]) > abs(best) && abs(d[c]) >= max(Look.contrast, Look.relative * m[c]) { best = d[c]; bestK = k; channel = c }
            }
            guard bestK > W, bestK < count - 1 - W else { continue }
            let l = abs(step(bestK - 1).diff[channel]), m = abs(best), r = abs(step(bestK + 1).diff[channel]), bend = l - 2 * m + r
            let shift = bend < 0 ? min(0.5, max(-0.5, 0.5 * (l - r) / bend)) : 0
            found.append((s, Double(bestK - R - W) + shift, best > 0))
        }
    }
    let nothing = tried * 2 >= Look.samples ? EdgeSearch.missing : .unseen
    let up = found.filter(\.rising), down = found.filter { !$0.rising }
    let same = up.count > down.count ? up : down
    let need = max(8, Int((Look.agree * Double(tried)).rounded(.up)))
    guard same.count >= need else { return nothing }

    // The line most points agree on; pieces, shadows and hands spoil some of them
    var line = (o: 0.0, k: 0.0), most = 0, spread = Double.infinity
    for i in 0..<same.count { for j in (i + 1)..<max(i + 1, same.count) where same[j].s - same[i].s > long * 0.2 {
        let k = (same[j].o - same[i].o) / (same[j].s - same[i].s), o = same[i].o - k * same[i].s
        var n = 0, sum = 0.0
        for p in same { let e = abs(p.o - o - k * p.s); if e < Look.tolerance { n += 1; sum += e } }
        if n > most || (n == most && sum < spread) { most = n; spread = sum; line = (o, k) }
    } }
    guard most >= need else { return nothing }
    let good = same.filter { abs($0.o - line.o - line.k * $0.s) < Look.tolerance }
    let n = Double(good.count), ms = good.reduce(0) { $0 + $1.s } / n, mo = good.reduce(0) { $0 + $1.o } / n
    let ss = good.reduce(0) { $0 + ($1.s - ms) * ($1.s - ms) }
    guard ss > 0 else { return nothing }
    let k = good.reduce(0) { $0 + ($1.s - ms) * ($1.o - mo) } / ss
    func point(_ s: Double, _ o: Double) -> Vec2 { Vec2(a.x + s * dx + o * nx, a.y + s * dy + o * ny) }
    return .found(Edge(at: point(ms, mo), along: Vec2(dx + k * nx, dy + k * ny), points: good.map { point($0.s, mo + k * ($0.s - ms)) }))
}

/// Fits lines to the edges of the paper and intersects them. Corners in any order, returned in the same one.
/// A side without clear contrast keeps its line; `reach` is how far the edge may lie from the given line, px.
public func refineCorners(_ corners: [Vec2], image: PixelImage, reach: Double) -> [Vec2] {
    guard let order = ring(corners) else { return corners }
    var q = order.map { corners[$0] }
    for reach in [reach, min(reach, 4)] { // the second pass looks across the edge at the right angle
        let lines = (0..<4).map { i -> (at: Vec2, along: Vec2) in
            let a = q[i], b = q[(i + 1) % 4]
            return findEdge(a, b, image, reach: reach).map { ($0.at, $0.along) } ?? (a, Vec2(b.x - a.x, b.y - a.y))
        }
        q = (0..<4).map { i in
            let (p, d) = lines[(i + 3) % 4], (r, e) = lines[i], det = d.x * e.y - d.y * e.x
            guard abs(det) > 1e-9 else { return q[i] }
            let t = ((r.x - p.x) * e.y - (r.y - p.y) * e.x) / det, c = Vec2(p.x + t * d.x, p.y + t * d.y)
            let far = ((c.x - q[i].x) * (c.x - q[i].x) + (c.y - q[i].y) * (c.y - q[i].y)).squareRoot()
            return far <= 4 * reach ? c : q[i]
        }
    }
    var out = corners
    for (i, k) in order.enumerated() { out[k] = q[i] }
    return ring(out) == nil ? corners : out
}
