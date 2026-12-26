// Finds the coloured pieces. Everything above the table is seen on the same ray from the point below the camera, only
// farther out. So in polar coordinates around that point the direction is right, and the near rim is the foot.
// Works in sheet coordinates throughout: the result does not depend on how the sensor is turned.

import Foundation
import RadarTypes

func hueDifference(_ a: Double, _ b: Double) -> Double {
    let d = abs(a - b).truncatingRemainder(dividingBy: 360)
    return d > 180 ? 360 - d : d
}

func hue(_ r: Double, _ g: Double, _ b: Double) -> Double {
    let top = max(r, g, b), d = top - min(r, g, b)
    if d <= 0 { return 0 }
    let h = top == r ? (g - b) / d : top == g ? 2 + (b - r) / d : 4 + (r - g) / d
    return (h * 60 + 360).truncatingRemainder(dividingBy: 360)
}

/// Part of the picture that can show the sheet
struct Window {
    let x0, y0, width, height: Int
    init(_ view: SheetView) { self.init(view, around: view.corners) }

    /// Around these points; all of the picture if one of them lies behind the camera
    init(_ view: SheetView, around points: [Vec2?]) {
        let W = view.camera.width, H = view.camera.height, c = points.compactMap { $0 }
        var (l, t, r, b) = (0.0, 0.0, Double(W - 1), Double(H - 1))
        if c.count == points.count, !c.isEmpty {
            l = max(l, c.map(\.x).min()!.rounded(.down)); r = min(r, c.map(\.x).max()!.rounded(.up))
            t = max(t, c.map(\.y).min()!.rounded(.down)); b = min(b, c.map(\.y).max()!.rounded(.up))
        }
        x0 = r >= l ? Int(l) : 0; y0 = b >= t ? Int(t) : 0
        width = r >= l ? Int(r - l) + 1 : 0; height = b >= t ? Int(b - t) + 1 : 0
    }
}

/// Brightness and tint of the bare paper on a coarse grid on the sheet, per channel
private struct Paper {
    static let long = 8, short = 6
    let cols, rows: Int
    let kx, ky: Double
    var grid: [V]

    init(size: SheetSize, box: Window, stride: Int, px: UnsafePointer<UInt8>, inside: [Bool], u: [Float], v: [Float]) {
        let cols = size.width >= size.depth ? Self.long : Self.short, rows = size.width >= size.depth ? Self.short : Self.long
        self.cols = cols; self.rows = rows
        kx = Double(cols) / size.width; ky = Double(rows) / size.depth
        var hist = [[Int]](repeating: [Int](repeating: 0, count: 256), count: 3), n = 0
        for y in Swift.stride(from: 0, to: box.height, by: 2) { for x in Swift.stride(from: 0, to: box.width, by: 2) where inside[y * box.width + x] {
            let i = ((y + box.y0) * stride + x + box.x0) * 4
            for j in 0..<3 { hist[j][Int(px[i + j])] += 1 }
            n += 1
        } }
        var base = V.zero
        for j in 0..<3 {
            var s = 0, level = 255
            while level > 1 { s += hist[j][level]; if Double(s) >= Double(n) * 0.3 { break }; level -= 1 }
            base[j] = Double(max(level, 1))
        }
        var sum = [V](repeating: .zero, count: cols * rows), used = [Int](repeating: 0, count: cols * rows), all = used
        for y in Swift.stride(from: 0, to: box.height, by: 2) { for x in Swift.stride(from: 0, to: box.width, by: 2) {
            let k = y * box.width + x
            if !inside[k] { continue }
            let c = min(rows - 1, Int(Double(v[k]) * ky)) * cols + min(cols - 1, Int(Double(u[k]) * kx))
            all[c] += 1
            let i = ((y + box.y0) * stride + x + box.x0) * 4
            let color = V(Double(px[i]), Double(px[i + 1]), Double(px[i + 2])), t = color / base, top = t.max()
            if top < 0.4 || (top - t.min()) / top > 0.22 { continue }
            sum[c] += color; used[c] += 1
        } }
        var cells: [V?] = sum.indices.map { used[$0] > 12 && Double(used[$0]) > Double(all[$0]) * 0.15 ? sum[$0] / Double(used[$0]) : nil }
        if cells.allSatisfy({ $0 == nil }) { cells = cells.map { _ in base } }
        while cells.contains(where: { $0 == nil }) { // covered cells take the mean of their neighbours
            let old = cells
            for k in old.indices where old[k] == nil {
                let x = k % cols, y = k / cols
                let near = [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)].compactMap { a, b in
                    a >= 0 && b >= 0 && a < cols && b < rows ? old[b * cols + a] : nil
                }
                if !near.isEmpty { cells[k] = near.reduce(.zero, +) / Double(near.count) }
            }
        }
        grid = cells.map { $0! }
    }

    @inline(__always) func at(_ u: Double, _ v: Double) -> V {
        let gx = min(Double(cols - 1), max(0, u * kx - 0.5)), gy = min(Double(rows - 1), max(0, v * ky - 0.5))
        let ix = min(cols - 2, Int(gx)), iy = min(rows - 2, Int(gy)), fx = gx - Double(ix), fy = gy - Double(iy), k = iy * cols + ix
        let c = (grid[k] * (1 - fx) + grid[k + 1] * fx) * (1 - fy) + (grid[k + cols] * (1 - fx) + grid[k + cols + 1] * fx) * fy
        return pointwiseMax(c, V(repeating: 1))
    }
}

/// Connected areas of the same label as lists of pixels; a gap of one pixel does not split a piece
func components(_ mask: [UInt8], _ w: Int, _ h: Int) -> [[Int]] {
    var seen = [Bool](repeating: false, count: mask.count), stack: [Int] = [], list: [[Int]] = []
    for start in 0..<mask.count where mask[start] != 0 && !seen[start] {
        var px: [Int] = []
        seen[start] = true
        stack.append(start)
        while let k = stack.popLast() {
            px.append(k)
            let x = k % w, y = k / w
            for yy in max(0, y - 2)...min(h - 1, y + 2) { for xx in max(0, x - 2)...min(w - 1, x + 2) {
                let o = yy * w + xx
                if mask[o] == mask[start] && !seen[o] { seen[o] = true; stack.append(o) }
            } }
        }
        if px.count >= 12 { list.append(px) }
    }
    return list
}

private let other: UInt8 = 9
/// Things over a hand's skin have to stand this high to count when there is depth, cm. A warm glow on the paper does not.
private let skinHeight = 1.5
/// Colour that reaches no farther than this beyond the ignored rim may be the table, cm: it appears as soon as the sheet
/// lies a few millimetres off, and must pass neither for a hand nor for a piece
private let strip = 0.7
/// A strip of table is long or thinner than this, cm. Compact colour there is a small die at the edge.
private let thin = 0.45

/// The part of the picture that is looked at, with what is known of every pixel, and the measuring of things in it
struct Canvas {
    let view: SheetView
    let box: Window
    let relief: Relief?
    /// Is looked at
    private(set) var inside: [Bool]
    /// Place on the sheet, cm
    private(set) var gu, gv: [Float]
    private(set) var any = false
    /// Which kind of thing a pixel belongs to, 0 for none
    var label: [UInt8]
    var hues, sats: [Float]
    /// Which thing a pixel belongs to, for the depth points
    private var ids: [Int32]
    private var lastId: Int32 = 0

    init(_ view: SheetView, _ box: Window, _ relief: Relief?, inside test: (_ u: Double, _ v: Double) -> Bool) {
        let bw = box.width, bh = box.height, N = bw * bh, t = view.toPlane
        self.view = view; self.box = box; self.relief = relief
        var inside = [Bool](repeating: false, count: N), gu = [Float](repeating: 0, count: N), gv = gu, any = false
        for y in 0..<bh { for x in 0..<bw {
            let h = t.apply(Double(x + box.x0), Double(y + box.y0))
            if h.z <= 1e-9 { continue }
            let u = h.x / h.z, v = h.y / h.z, k = y * bw + x
            gu[k] = Float(u); gv[k] = Float(v)
            if test(u, v) { inside[k] = true; any = true }
        } }
        self.inside = inside; self.gu = gu; self.gv = gv; self.any = any
        label = [UInt8](repeating: 0, count: N); hues = [Float](repeating: 0, count: N); sats = hues
        ids = [Int32](repeating: 0, count: relief == nil ? 0 : N)
    }

    /// Height in cm that the share `part` of the depth points on these pixels stays below
    mutating func height(_ part: Double, _ px: [Int]) -> Double? {
        guard let relief else { return nil }
        let bw = box.width, bh = box.height
        lastId += 1
        for k in px { ids[k] = lastId }
        return relief.height(part) { c, r in
            let x = c - box.x0, y = r - box.y0
            return x >= 0 && y >= 0 && x < bw && y < bh && ids[y * bw + x] == lastId
        }
    }

    /// Place, size and colour of the thing on these pixels, and its area in cm² as seen by the camera
    func measure(_ px: [Int]) -> (piece: Piece, area: Double) {
        let bw = box.width, cam = view.cameraOnSheet, focal = (view.camera.fx + view.camera.fy) / 2
        var mu = 0.0, mv = 0.0, hx = 0.0, hy = 0.0, x0 = Int.max, x1 = -1, y0 = Int.max, y1 = -1
        var u0 = Float.infinity, u1 = -Float.infinity, v0 = u0, v1 = u1
        for k in px {
            let x = k % bw, y = k / bw
            mu += Double(gu[k]); mv += Double(gv[k])
            x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y)
            u0 = min(u0, gu[k]); u1 = max(u1, gu[k]); v0 = min(v0, gv[k]); v1 = max(v1, gv[k])
            let h = Double(hues[k]) * .pi / 180, s = Double(sats[k])
            hx += cos(h) * s; hy += sin(h) * s
        }
        mu /= Double(px.count); mv /= Double(px.count)
        let mid = atan2(mu - cam.x, mv - cam.y), few = Swift.stride(from: 0, to: px.count, by: max(1, px.count / 20000))
        var rs: [Double] = [], angles: [Double] = [], ss: [Float] = []
        for i in few {
            let k = px[i], du = Double(gu[k]) - cam.x, dv = Double(gv[k]) - cam.y
            rs.append((du * du + dv * dv).squareRoot())
            var a = atan2(du, dv) - mid
            if a > .pi { a -= 2 * .pi }
            if a < -.pi { a += 2 * .pi }
            angles.append(a); ss.append(sats[k])
        }
        rs.sort(); angles.sort(); ss.sort()
        func at<T>(_ list: [T], _ q: Double) -> T { list[Int((q * Double(list.count - 1)).rounded())] }
        let near = at(rs, 0.01), far = at(rs, 0.99), left = at(angles, 0.01), right = at(angles, 0.99)
        let out = ((mu - cam.x) * (mu - cam.x) + (mv - cam.y) * (mv - cam.y)).squareRoot()
        var x, y, w, h: Double
        if atan2(cam.z, out) > 1.22 { // more than 70 degrees: no foot is seen; centre of the area, lowered from half a die
            let k = 1 - 0.75 / cam.z
            x = cam.x + (mu - cam.x) * k; y = cam.y + (mv - cam.y) * k
            w = Double(max(u1 - u0, v1 - v0)); h = 0
        } else {
            w = 2 * near * tan(min(1.4, (right - left) / 2))
            let r = near + w / 2, a = mid + (left + right) / 2
            x = cam.x + sin(a) * r; y = cam.y + cos(a) * r
            h = max(0, cam.z * (1 - (near + w) / far))
        }
        let dx = cam.x - x, dy = cam.y - y, scale = focal / (dx * dx + dy * dy + cam.z * cam.z).squareRoot() // px per cm there
        let piece = Piece(color: nil, x: x, y: y, width: w, height: h,
                          hue: (atan2(hy, hx) * 180 / .pi + 360).truncatingRemainder(dividingBy: 360), saturation: Double(at(ss, 0.5)),
                          covered: covered(px, mu, mv, out),
                          box: [Double(x0 + box.x0), Double(y0 + box.y0), Double(x1 + box.x0), Double(y1 + box.y0)])
        return (piece, Double(px.count) / (scale * scale))
    }

    /// Is the foot hidden by something coloured in front of it, or cut off by the rim of the picture?
    /// "In front" is the way to the point below the camera, in whatever direction that lies in the picture.
    func covered(_ px: [Int], _ mu: Double, _ mv: Double, _ out: Double) -> Bool {
        let bw = box.width, bh = box.height, cam = view.cameraOnSheet
        guard out > 0.5, let a = view.toImage(mu, mv),
              let b = view.toImage(mu + (cam.x - mu) / out * 0.1, mv + (cam.y - mv) / out * 0.1) else { return false }
        let long = ((b.x - a.x) * (b.x - a.x) + (b.y - a.y) * (b.y - a.y)).squareRoot()
        guard long > 0 else { return false }
        let dx = (b.x - a.x) / long, dy = (b.y - a.y) / long
        // the pixel nearest to the camera in every strip of 1 px along that direction
        var foot: [Int: (along: Double, k: Int)] = [:]
        for k in px {
            let x = Double(k % bw), y = Double(k / bw), along = x * dx + y * dy, strip = Int((x * dy - y * dx).rounded())
            if along > foot[strip]?.along ?? -.infinity { foot[strip] = (along, k) }
        }
        var blocked = 0
        for (_, k) in foot.values {
            for d in 1...4 {
                let x = Int((Double(k % bw) + Double(d) * dx).rounded()), y = Int((Double(k / bw) + Double(d) * dy).rounded())
                if x + box.x0 < 0 || y + box.y0 < 0 || x + box.x0 >= view.camera.width || y + box.y0 >= view.camera.height { blocked += 1; break }
                if x < 0 || y < 0 || x >= bw || y >= bh { break }
                let o = label[y * bw + x]
                if o != 0 && o != label[px[0]] { blocked += 1; break }
            }
        }
        return Double(blocked) > 0.3 * Double(foot.count)
    }
}

func detect(_ image: PixelImage, _ view: SheetView, _ relief: Relief?, _ colors: [LearnedColor]?, _ settings: Settings) -> Sight {
    let box = Window(view), bw = box.width, bh = box.height, N = bw * bh, stride = image.width
    let size = view.sheet.size, m = settings.margin
    var canvas = Canvas(view, box, relief) { u, v in u >= m && u <= size.width - m && v >= m && v <= size.depth - m }
    // A sheet out of the picture must not look like an empty one
    guard canvas.any else { return Sight(raised: true) }

    let inside = canvas.inside, gu = canvas.gu, gv = canvas.gv
    var label = canvas.label, hues = canvas.hues, sats = canvas.sats
    let need = (colors ?? []).map { min(settings.satMin, 0.6 * $0.saturation) }
    let lowest = min(settings.satMin, settings.skinSat, need.min() ?? 1)
    image.pixels.withUnsafeBufferPointer { buffer in
        let px = buffer.baseAddress!
        let paper = Paper(size: size, box: box, stride: stride, px: px, inside: inside, u: gu, v: gv)
        for y in 0..<bh { for x in 0..<bw {
            let k = y * bw + x
            if !inside[k] { continue }
            let i = ((y + box.y0) * stride + x + box.x0) * 4, white = paper.at(Double(gu[k]), Double(gv[k]))
            let r = Double(px[i]) / white.x, g = Double(px[i + 1]) / white.y, b = Double(px[i + 2]) / white.z
            let top = max(r, g, b), d = top - min(r, g, b)
            if d < 0.08 || top < 0.1 || d < lowest * top { continue }
            let s = d / top, h = hue(r, g, b)
            hues[k] = Float(h); sats[k] = Float(s)
            guard let colors else { if s >= settings.satMin { label[k] = other }; continue }
            var best = -1, near = settings.hueTolerance
            for (p, c) in colors.enumerated() { let dh = hueDifference(h, c.hue); if dh <= near { near = dh; best = p } }
            if best >= 0 && s >= need[best] { label[k] = UInt8(best + 1) } else if s >= settings.satMin { label[k] = other }
        } }
    }

    canvas.label = label; canvas.hues = hues; canvas.sats = sats

    func onlyRim(_ px: [Int]) -> Bool {
        var u0 = Double.infinity, u1 = -u0, v0 = u0, v1 = u1
        for k in px {
            let u = Double(gu[k]), v = Double(gv[k])
            if min(u, size.width - u, v, size.depth - v) >= m + strip { return false }
            u0 = min(u0, u); u1 = max(u1, u); v0 = min(v0, v); v1 = max(v1, v)
        }
        return max(u1 - u0, v1 - v0) > settings.maxWidth || min(u1 - u0, v1 - v0) < thin
    }

    var pieces: [Piece] = [], odd: [Piece] = []
    for px in components(label, bw, bh) where !onlyRim(px) {
        var (piece, area) = canvas.measure(px)
        let mark = label[px[0]]
        if area < settings.minArea { continue }
        if piece.width > settings.maxWidth || piece.height > settings.maxHeight { odd.append(piece); continue }
        if let colors {
            if mark == other { if area > 4 * settings.minArea { odd.append(piece) }; continue }
            piece.color = colors[Int(mark) - 1].color
        }
        piece.measuredHeight = canvas.height(0.9, px)
        pieces.append(piece)
    }
    // A hand is pale, its patches may look like any warm colour: one mask for all of it. Only its size tells it from
    // the glow around a red piece. With depth the colour alone never counts: the thing has to stand above the paper.
    if odd.isEmpty {
        var skin = [UInt8](repeating: 0, count: N)
        for k in 0..<N where Double(sats[k]) >= settings.skinSat && hueDifference(Double(hues[k]), 18) < 32 { skin[k] = 1 }
        for px in components(skin, bw, bh) where !onlyRim(px) {
            let (blob, area) = canvas.measure(px)
            guard area > 4, blob.width > settings.maxWidth || blob.height > settings.maxHeight else { continue }
            if relief != nil, canvas.height(0.5, px) ?? 0 < skinHeight { continue }
            odd.append(blob)
        }
    }
    // The order of finding depends on how the sensor is turned
    pieces.sort { ($0.x, $0.y) < ($1.x, $1.y) }
    odd.sort { ($0.x, $0.y) < ($1.x, $1.y) }
    return Sight(pieces: pieces, odd: odd, raised: relief?.raised(settings, size) ?? false)
}
