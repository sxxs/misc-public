// Pieces and marks on the bare table: whatever has another colour than the table, and the size and shape of a piece.

import Foundation
import RadarTypes

/// Something small and colourful that stands on the table
struct Blob {
    var piece: Piece
    /// cm² as seen by the camera
    var area: Double
    /// How far its colour lies from the ground, in the spread of the ground
    var strength: Double
    /// Its number in the picture, for `covers`
    var id: UInt8 = 0
}

struct TableSight {
    var blobs: [Blob] = []
    /// Too large for a piece
    var odd: [Blob] = []
    /// As small as a piece, but of a colour no piece has
    var strange: [Blob] = []
    /// Nothing of the asked region is in the picture, or the table cannot be told from the rest
    var blind = false
    /// Share of the visible places right before and beside a thing that show the bare table
    var bare: (Blob) -> Double = { _ in 0 }
    /// Whether the thing is what the camera sees at a point of the table, so many cm above it
    var covers: (Blob, Vec2, _ height: Double) -> Bool = { _, _, _ in false }
}

/// A colour that is looked for
struct Shade {
    var hue, saturation: Double
}

private enum Paint {
    static let named: UInt8 = 1
    static let other: UInt8 = 200
    /// Brighter than the table and of another tint: light on the lacquer, or a pale hand
    static let glow: UInt8 = 201
    /// Not decided yet
    static let open: UInt8 = 202
    /// Paint swallows one of the colours that the table throws back; light on the lacquer only adds some, and a shadow takes
    /// from all alike: share of the table's light in the weakest channel, and of the strongest channel in the weakest
    static let bright: Float = 0.7, uneven: Float = 0.45
    /// If the weakest channel falls as low as this, half the distance in tint is enough: orange paint on orange wood
    static let swallowed: Float = 0.25
    /// Shadows are no darker than this, as a logarithm. Dark paint in a bluish reflection has nearly the tint of its
    /// surroundings; every further step makes its distance count more, up to a limit.
    static let shadow: Float = 1.5, darker: Float = 1.5
    /// Colours paler than this are no paint
    static let pale = 0.22
    /// Hues that wood has, too. What yellow and green pieces mirror in the lacquer looks the same, but it is paler than
    /// yellow paint: least saturation, and as a share of the learned one if that is less. Never more: marks of strong paint
    /// say nothing about paler pieces.
    static let woody = 25.0...75.0, yellow = 0.6, paler = 0.72
    /// The rim of a thing blends with the table. Its body begins at this share of its full strength.
    static let body: Float = 0.4
    /// Narrower or lower things are no pieces, cm
    static let width = 0.55
    /// Share of the pixels that have to lie inside the thing and not on its rim: shiny fringes are all rim
    static let core = 0.1
    /// Area above which something without the size of a piece gets in the way, cm²
    static let large = 4.0
    /// Below the foot of a thing dark lacquer mirrors it, or shows its own colour because the thing takes a reflection away.
    /// Both lie on the way from the tint of the thing to that of the table, at least this share of it.
    static let mirrored: Float = 0.1
    /// Cm which so few pixels never cover on a thing
    static let scattered = 0.6
    /// Steeper than this no foot is seen, degrees; the same limit as in Canvas.measure
    static let steep = 70.0
}

/// Of the values at these pixels; of large things a sample is enough
private func quantile(_ q: Double, _ px: [Int], _ values: [Float]) -> Float {
    let some = stride(from: 0, to: px.count, by: max(1, px.count / 1000)).map { values[px[$0]] }.sorted()
    return some[Int(q * Double(some.count - 1))]
}

/// `within` says for a point on the table (cm) whether it matters. `shades` nil: any colour is good.
func lookAtTable(_ image: PixelImage, _ view: SheetView, _ box: Window, _ known: (ground: Ground, cells: Cells), relief: Relief?, shades: [Shade]?,
                 settings: Settings, within: (_ u: Double, _ v: Double) -> Bool) -> TableSight {
    var canvas = Canvas(view, box, relief, inside: within)
    guard canvas.any else { return TableSight(blind: true) }
    let bw = box.width, bh = box.height, N = bw * bh, stride = image.width, limit = Float(settings.groundDistance)
    let ground = known.ground, cells = known.cells, table = cells.light.map(tint), palette = ground.palette(table)
    let yellow = shades?.filter { Paint.woody.contains($0.hue) }.map { min(Paint.yellow, Paint.paler * $0.saturation) }.min() ?? Paint.yellow
    var away = [Float](repeating: 0, count: N), label = canvas.label, hues = canvas.hues, sats = canvas.sats

    // The camera changes its exposure: how much brighter the table is than in the reference
    var ratios: [Float] = []
    image.pixels.withUnsafeBufferPointer { px in
        for y in Swift.stride(from: 3, to: bh, by: 7) { for x in Swift.stride(from: 3, to: bw, by: 7) {
            let k = y * bw + x
            guard canvas.inside[k] else { continue }
            let c = cells.nearest(Double(canvas.gu[k]), Double(canvas.gv[k]))
            ratios.append(linearLight[Int(px[((y + box.y0) * stride + x + box.x0) * 4 + 1])] / max(0.003, cells.light[c].y))
        } }
    }
    ratios.sort()
    let gain = ratios.isEmpty ? 1 : max(0.05, ratios[ratios.count / 2]), dimmed = log(gain)

    image.pixels.withUnsafeBufferPointer { buffer in canvas.inside.withUnsafeBufferPointer { inside in withLogLight { logs in
    away.withUnsafeMutableBufferPointer { away in label.withUnsafeMutableBufferPointer { label in
    hues.withUnsafeMutableBufferPointer { hues in sats.withUnsafeMutableBufferPointer { sats in
        let px = buffer.baseAddress!
        for y in 0..<bh { for x in 0..<bw {
            let k = y * bw + x
            if !inside[k] { continue }
            let i = ((y + box.y0) * stride + x + box.x0) * 4
            let (t, l) = tint(px[i], px[i + 1], px[i + 2], logs)
            var d = ground.distance(t, from: ground.middle, bright: l)
            if d * (1 + Paint.darker) < limit && d < limit / 2 { continue }
            let cell = cells.nearest(Double(canvas.gu[k]), Double(canvas.gv[k]))
            d = min(d, ground.distance(t, from: table[cell].tint, bright: l))
            for p in palette { d = min(d, ground.distance(t, from: p, bright: l)) }
            d *= 1 + min(Paint.darker, max(0, table[cell].bright + dimmed - l - Paint.shadow))
            if d < limit / 2 { continue }
            let share = Light3(linearLight[Int(px[i])], linearLight[Int(px[i + 1])], linearLight[Int(px[i + 2])]) / (cells.light[cell] * gain + 1e-4)
            if share.min() >= Paint.uneven * share.max() {
                if d >= limit && share.min() >= Paint.bright { away[k] = d; label[k] = Paint.glow }
                continue
            }
            if d < limit, share.min() >= Paint.swallowed * share.max() { continue }
            away[k] = d
            let r = Double(px[i]), g = Double(px[i + 1]), b = Double(px[i + 2]), top = max(r, g, b), s = top > 0 ? (top - min(r, g, b)) / top : 0
            if s < Paint.pale { continue }
            let h = hue(r, g, b)
            if s < yellow, Paint.woody.contains(h) { continue }
            hues[k] = Float(h); sats[k] = Float(s)
            guard let shades else { label[k] = Paint.named; continue }
            var best = -1, near = settings.hueTolerance
            for (p, c) in shades.enumerated() { let dh = hueDifference(h, c.hue); if dh <= near { near = dh; best = p } }
            if best >= 0 { label[k] = Paint.named + UInt8(best) } else if s >= settings.satMin { label[k] = Paint.other }
        } }
    } } } } } } }

    /// Without what the lacquer mirrors below the foot. From the near end inwards, stripe by stripe, until the paint begins.
    func standing(_ px: [Int]) -> [Int] {
        let cam = view.cameraOnSheet
        func far(_ k: Int) -> Double { let x = Double(canvas.gu[k]) - cam.x, y = Double(canvas.gv[k]) - cam.y; return (x * x + y * y).squareRoot() }
        let list = px.map { (k: $0, far: far($0)) }.sorted { ($0.far, $0.k) < ($1.far, $1.k) }
        guard px.count >= 40, atan2(cam.z, list[list.count / 2].far) * 180 / .pi < Paint.steep else { return px }
        /// Its colour with the strongest channel at 1
        func paint(_ part: ArraySlice<(k: Int, far: Double)>) -> Light3 {
            var c = Light3.zero
            for j in 0..<3 {
                c[j] = part.map { p in linearLight[Int(image.pixels[((p.k / bw + box.y0) * stride + p.k % bw + box.x0) * 4 + j])] }.sorted()[part.count / 2]
            }
            return c / max(c.max(), 1e-4)
        }
        // No more than half of it is a mirror image
        let own = paint(list[(list.count / 2)...]), stripe = max(6, Int(Double(px.count).squareRoot() / 2))
        func way(_ from: Int) -> Float {
            let part = list[from..<(from + stripe)], k = part[from + stripe / 2].k, wood = cells.light[cells.nearest(Double(canvas.gu[k]), Double(canvas.gv[k]))]
            let all = wood / max(wood.max(), 1e-4) - own
            return ((paint(part) - own) * all).sum() / max((all * all).sum(), 1e-4)
        }
        let last = list.count / 2 - stripe
        var from = 0, ways: [Float] = []
        // A few scattered pixels are no foot
        while from <= last, list[from + stripe].far - list[from].far > Paint.scattered { from += stripe }
        let foot = from
        while from <= last, case let w = way(from), w >= Paint.mirrored { ways.append(w); from += stripe }
        // A mirror image ends with a step. Without one it is a glossy side of the thing itself.
        func mean(_ v: [Float]) -> Float { v.reduce(0, +) / Float(max(1, v.count)) }
        let next = Swift.stride(from: from, to: min(from + 3 * stripe, list.count - stripe), by: stripe).map(way)
        if mean(next) > mean(ways) / 2 { from = foot }
        return from > 0 ? list[from...].map(\.k) : px
    }

    /// Share of pixels with the same label two pixels away on all four sides, one pixel for something far away
    func core(_ px: [Int]) -> Double {
        let mark = label[px[0]], o = px.count < 500 ? 1 : 2
        let n = px.reduce(0) { n, k in
            let x = k % bw, y = k / bw
            return n + (x >= o && y >= o && x < bw - o && y < bh - o && label[k - o] == mark && label[k + o] == mark && label[k - o * bw] == mark && label[k + o * bw] == mark ? 1 : 0)
        }
        return Double(n) / Double(px.count)
    }

    if shades != nil {
        // The shaded side of a die, its rim or worn paint may have another hue than was learned. Such pixels belong to the
        // colour next to them, if the thing they hang on has one.
        for all in components(label.map { $0 == 0 || $0 == Paint.glow ? 0 : 1 }, bw, bh) {
            let kinds = Dictionary(grouping: all) { label[$0] }.filter { $0.key != Paint.other }, most = kinds.values.map(\.count).max() ?? 0
            let sure = Set(kinds.filter { $0.value.count * 5 >= most && $0.value.count * 10 >= all.count && core($0.value) >= Paint.core }.keys)
            if sure.isEmpty || (sure.count == 1 && kinds.count == 1 && most == all.count) { continue }
            var next = all.filter { sure.contains(label[$0]) }
            for k in all where !sure.contains(label[k]) { label[k] = Paint.open }
            while !next.isEmpty {
                var more: [Int] = []
                for k in next {
                    let x = k % bw, y = k / bw
                    for yy in max(0, y - 2)...min(bh - 1, y + 2) { for xx in max(0, x - 2)...min(bw - 1, x + 2) where label[yy * bw + xx] == Paint.open {
                        label[yy * bw + xx] = label[k]
                        more.append(yy * bw + xx)
                    } }
                }
                next = more
            }
        }
    }
    canvas.label = label; canvas.hues = hues; canvas.sats = sats

    var out = TableSight(), owner = [UInt8](repeating: 0, count: N)
    for all in components(label, bw, bh) {
        let mark = label[all[0]]
        let strong = quantile(0.8, all, away)
        let px = mark == Paint.glow ? all : standing(all.filter { away[$0] >= Paint.body * strong })
        guard px.count >= 12 else { continue }
        var (piece, area) = canvas.measure(px)
        if area < settings.minArea { continue }
        let big = piece.width > settings.maxWidth || piece.height > settings.maxHeight
        if mark == Paint.glow {
            // With depth a hand stands out by its height. Without it nobody can tell it from a reflection: never guess.
            guard big, area > Paint.large else { continue }
            if relief != nil, canvas.height(0.5, px) ?? 0 < standsOut { continue }
            out.odd.append(Blob(piece: piece, area: area, strength: Double(strong)))
            continue
        }
        if big || mark == Paint.other {
            guard area > (big ? Paint.large : 4 * settings.minArea), core(px) >= Paint.core else { continue }
            let blob = Blob(piece: piece, area: area, strength: Double(strong))
            if big { out.odd.append(blob) } else { out.strange.append(blob) }
            continue
        }
        guard piece.width >= Paint.width, core(px) >= Paint.core else { continue }
        // Pips, gloss and rim are paler than the paint, whose hue is asked for
        let full = quantile(0.6, px, sats)
        var hx = 0.0, hy = 0.0
        for k in px where sats[k] >= full { let h = Double(hues[k]) * .pi / 180; hx += cos(h); hy += sin(h) }
        piece.hue = (atan2(hy, hx) * 180 / .pi + 360).truncatingRemainder(dividingBy: 360)
        piece.saturation = Double(quantile(0.8, px, sats))
        piece.measuredHeight = canvas.height(0.9, px)
        let id = UInt8(min(255, out.blobs.count + 1))
        for k in all { owner[k] = id }
        out.blobs.append(Blob(piece: piece, area: area, strength: Double(strong), id: id))
    }
    out.covers = { blob, p, height in
        guard let q = view.toImage(p.x, p.y, height) else { return false }
        let x = Int(q.x.rounded()) - box.x0, y = Int(q.y.rounded()) - box.y0
        return x >= 0 && y >= 0 && x < bw && y < bh && owner[y * bw + x] == blob.id
    }
    out.bare = { blob in
        let p = blob.piece, cam = view.cameraOnSheet, r = p.width / 2 + 0.7
        let front = atan2(cam.y - p.y, cam.x - p.x)
        var seen = 0, bare = 0
        // What lies behind the thing is hidden by it
        for i in -5...5 {
            let a = front + Double(i) * 0.36
            guard let q = view.toImage(p.x + r * cos(a), p.y + r * sin(a)) else { continue }
            let x = Int(q.x.rounded()) - box.x0, y = Int(q.y.rounded()) - box.y0
            guard x >= 0, y >= 0, x < bw, y < bh, canvas.inside[y * bw + x] else { continue }
            seen += 1
            if label[y * bw + x] == 0 { bare += 1 }
        }
        return seen >= 5 ? Double(bare) / Double(seen) : 0
    }
    return out
}

/// Things over a hand's skin have to stand this high to count when there is depth, cm
private let standsOut = 1.5
/// Something this large at that height is a hand that lies flat, cm²: pieces are smaller, also when LiDAR smears them
private let flatHand = 18.0
/// How far beyond the outline a foot may be found, cm: about the error of the measurement
private let slack = 0.3
/// A blob of the right colour so near to the empty place of a mark is that mark, pushed or knocked over, cm
private let strayed = 4.0
/// Height of a mark that was not measured, cm
private let usualHeight = 2.2

/// The region that matters for a field: things that stand in it, whose upper parts are seen behind it
struct Region {
    let outline: Outline, cam: Vec3, grow, pull: Double

    /// `grow` cm around the outline
    init(_ field: Field, _ view: SheetView, grow: Double) {
        outline = Outline(field.outline); cam = view.cameraOnSheet; self.grow = grow
        pull = cam.z > 4 ? 1 - 3.2 / cam.z : 0.2
    }

    /// What is seen at (u, v) may be up to 3.2 cm high and then stands nearer to the camera
    @inline(__always) func holds(_ u: Double, _ v: Double) -> Bool {
        outline.inner(u, v) >= -grow || outline.inner(cam.x + (u - cam.x) * pull, cam.y + (v - cam.y) * pull) >= -grow
    }

    func window(_ view: SheetView, _ corners: [Vec2]) -> Window {
        let mx = corners.reduce(0) { $0 + $1.x } / 4, my = corners.reduce(0) { $0 + $1.y } / 4
        let points = corners.flatMap { p -> [Vec2?] in
            let l = max(1e-9, ((p.x - mx) * (p.x - mx) + (p.y - my) * (p.y - my)).squareRoot()), k = 1 + 1.5 * grow / l
            let x = mx + k * (p.x - mx), y = my + k * (p.y - my)
            return [view.toImage(x, y), view.toImage(x, y, 3.2)]
        }
        return Window(view, around: points)
    }
}

func detectOnTable(_ image: PixelImage, _ view: SheetView, _ field: Field, _ look: TableLook?, _ relief: Relief?, _ colors: [LearnedColor]?, _ settings: Settings) -> Sight {
    let region = Region(field, view, grow: 1.5), box = region.window(view, field.outline)
    guard let known = look?.reference() ?? TableLook.guess(image, view) else { return Sight(raised: true) }
    let shades = colors.map { $0.map { Shade(hue: $0.hue, saturation: $0.saturation) } }
    let seen = lookAtTable(image, view, box, known, relief: relief, shades: shades, settings: settings, within: region.holds)
    // A field out of the picture must not look like an empty one
    if seen.blind { return Sight(raised: true) }

    func gap(_ b: Blob, _ x: Double, _ y: Double) -> Double { ((b.piece.x - x) * (b.piece.x - x) + (b.piece.y - y) * (b.piece.y - y)).squareRoot() }
    func off(_ b: Blob, _ m: Mark) -> Double { gap(b, m.at.x, m.at.y) }
    /// The mark may also stand where it was, behind a piece of its colour. A pushed one leaves the upper part of its old place
    /// open, for it is no higher than before and stands nearer to the camera; both together are higher than the mark.
    func hidden(_ m: Mark, _ b: Blob) -> Bool {
        let height = m.height ?? usualHeight, cam = region.cam
        if seen.covers(b, m.at, 0.8 * height) { return true }
        let steep = cam.z / max(1, ((m.at.x - cam.x) * (m.at.x - cam.x) + (m.at.y - cam.y) * (m.at.y - cam.y)).squareRoot())
        return m.height != nil && seen.covers(b, m.at, 0.5 * height) && b.piece.height > height + max(0.3, 0.5 * steep * off(b, m))
    }
    var free = seen.blobs.filter { b in !field.marks.contains { off(b, $0) < settings.markRadius } }
    for m in field.marks where !seen.blobs.contains(where: { off($0, m) < settings.markRadius }) {
        guard m.saturation > 0, let k = free.indices.filter({ off(free[$0], m) < strayed && hueDifference(free[$0].piece.hue, m.hue) < settings.hueTolerance })
            .min(by: { off(free[$0], m) < off(free[$1], m) }), !hidden(m, free[k]) else { continue }
        free.remove(at: k)
    }
    let outline = Outline(field.outline)
    var pieces = free.filter { outline.inner($0.piece.x, $0.piece.y) >= -slack }.map { b in
        var p = b.piece
        if let colors { p.color = colors.min { hueDifference($0.hue, p.hue) < hueDifference($1.hue, p.hue) }?.color }
        return p
    }
    // The sunny side of a piece may have another hue than the rest of it
    let strange = seen.strange.filter { s in
        !field.marks.contains { off(s, $0) < settings.markRadius } && !seen.blobs.contains { gap(s, $0.piece.x, $0.piece.y) < settings.markRadius }
    }
    var odd = (seen.odd + strange).filter { outline.inner($0.piece.x, $0.piece.y) >= -slack }.map(\.piece)
    pieces.sort { ($0.x, $0.y) < ($1.x, $1.y) }
    odd.sort { ($0.x, $0.y) < ($1.x, $1.y) }
    let raised = relief.map { $0.raised(settings, field.sheet.size) || $0.covers(standsOut, of: field.sheet.size) >= flatHand }
        ?? (look != nil && changedArea(image, view, outline, known, but: seen.blobs) >= flatHand)
    return Sight(pieces: pieces, odd: odd, raised: raised)
}

/// Skin is as warm as wood, so without depth a hand is told by its area: the largest connected one, cm², whose mean tint
/// is not the learned one. A reflection that has moved looks the same. Then the app says that it cannot tell.
private func changedArea(_ image: PixelImage, _ view: SheetView, _ outline: Outline, _ known: (ground: Ground, cells: Cells), but blobs: [Blob]) -> Double {
    let old = known.cells
    var now = Cells(x0: old.x0, y0: old.y0, cell: old.cell, cols: old.cols, rows: old.rows)
    _ = now.learn(image, view, leavingOut: blobs.map { Vec2($0.piece.x, $0.piece.y) })
    let changed = now.light.indices.map { k -> UInt8 in
        let x = old.x0 + (Double(k % old.cols) + 0.5) * old.cell, y = old.y0 + (Double(k / old.cols) + 0.5) * old.cell
        guard now.light[k].x >= 0, outline.inner(x, y) > 0 else { return 0 }
        let (t, l) = tint(now.light[k])
        return known.ground.distance(t, from: tint(old.light[k]).tint, bright: l) > newTint ? 1 : 0
    }
    return Double(components(changed, old.cols, old.rows).map(\.count).max() ?? 0) * old.cell * old.cell
}
/// Means of whole cells scatter far less than single pixels
private let newTint: Float = 1.5
