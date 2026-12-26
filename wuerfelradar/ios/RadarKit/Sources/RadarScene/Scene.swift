// Small ray tracer for test pictures and for the demo without a camera: a white sheet on a wooden table or a bare
// lacquered one (Board), dice, pawns, a hand. It has camera mathematics of its own and shares nothing with RadarVision, so that both
// cannot be wrong together. Without a Board no shine and no mixed light; never lens distortion.
// Units: cm. x to the right, y away from the camera, z up. Sheet from (0, 0) to its size.

import Foundation
import RadarTypes

typealias V = SIMD3<Double>

@inline(__always) func dot(_ a: V, _ b: V) -> Double { a.x * b.x + a.y * b.y + a.z * b.z }
func cross(_ a: V, _ b: V) -> V { V(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x) }
@inline(__always) func norm(_ a: V) -> V { a / dot(a, a).squareRoot() }

/// Repeatable random numbers from 0 to 1 (mulberry32), the same sequence as in the web version
public struct SceneRandom: Sendable {
    var state: UInt32
    public init(_ seed: Int) { state = UInt32(truncatingIfNeeded: seed) }
    public mutating func next() -> Double {
        state = state &+ 0x6d2b79f5
        var t = (state ^ (state >> 15)) &* (1 | state)
        t = (t &+ ((t ^ (t >> 7)) &* (61 | t))) ^ t
        return Double(t ^ (t >> 14)) / 4294967296
    }
    public mutating func next(_ from: Double, _ to: Double) -> Double { from + (to - from) * next() }
}

public enum Thing: Equatable, Sendable {
    /// turn in radians
    case die(PieceColor, Double, Double, turn: Double = 0, size: Double = 1.5)
    case pawn(PieceColor, Double, Double, height: Double = 3)
    /// A resting hand, about 4 cm high; `lift` raises it above the sheet, cm
    case hand(Double, Double, lift: Double = 0)
    /// A pawn 2.5 cm high that was knocked over: middle of its foot, direction of its head in radians
    case fallen(PieceColor, Double, Double, turn: Double = 0)
}

/// `from` points to the lamp; `slope` darkens the sheet from left to right
public struct Light: Equatable, Sendable {
    public var from: Vec3
    public var sun, sky: Double
    public var tint: [Double]
    public var slope: Double
    public init(from: Vec3, sun: Double, sky: Double, tint: [Double], slope: Double) {
        self.from = from; self.sun = sun; self.sky = sky; self.tint = tint; self.slope = slope
    }
    public static let day = Light(from: Vec3(-0.5, 0.4, 0.9), sun: 0.5, sky: 0.45, tint: [1, 1, 1], slope: 0)
    public static let evening = Light(from: Vec3(0.6, 0.5, 0.7), sun: 0.42, sky: 0.16, tint: [1, 0.78, 0.5], slope: 0.35)
}

/// Height above the table, distance to the front edge, side offset from the middle of the sheet. Looks at a point
/// on the sheet (`aim`: share of its depth). Roll in degrees: a phone held upright, whose sensor picture lies on
/// its side, has roll 90 or -90 here. f relative to the long side of the picture.
public struct SceneCamera: Equatable, Sendable {
    public var height, dist, side: Double
    public var size: SheetSize
    public var roll, f: Double
    public var width, tall: Int
    public var aim: Double
    /// Real lenses: the principal point lies beside the middle of the picture, px, and pixels are not quite square
    public var shift = Vec2(0, 0)
    public var fyByFx = 1.0

    public init(height: Double = 13, dist: Double = 30, side: Double = 0, size: SheetSize = .landscape, roll: Double = 0,
                f: Double = 0.78, width: Int = 540, tall: Int = 960, aim: Double = 0.4) {
        self.height = height; self.dist = dist; self.side = side; self.size = size; self.roll = roll
        self.f = f; self.width = width; self.tall = tall; self.aim = aim
    }

    /// cx and cy count from the outer edge of the picture
    struct Frame {
        var pos, fwd, right, down: V
        var f, fy, cx, cy: Double
        /// Ray through a point of the picture, length 1 along the optical axis
        @inline(__always) func ray(_ px: Double, _ py: Double) -> V { fwd + (px - cx) / f * right + (py - cy) / fy * down }
    }

    var frame: Frame {
        let pos = V(size.width / 2 + side, -dist, height)
        let fwd = norm(V(size.width / 2, size.depth * aim, 0) - pos)
        let right = norm(cross(fwd, V(0, 0, 1))), down = cross(fwd, right)
        let c = cos(roll * .pi / 180), s = sin(roll * .pi / 180)
        let focal = f * Double(max(width, tall))
        return Frame(pos: pos, fwd: fwd, right: c * right + s * down, down: c * down - s * right, f: focal, fy: focal * fyByFx,
                     cx: Double(width) / 2 + shift.x, cy: Double(tall) / 2 + shift.y)
    }

    /// Place of the lens in sheet coordinates, cm
    public var position: Vec3 { let p = frame.pos; return Vec3(p.x, p.y, p.z) }

    /// Image point of a point in sheet coordinates (cm); pixel (0, 0) is the centre of the upper left pixel
    public func see(_ p: Vec3) -> Vec2 {
        let c = frame, d = V(p.x, p.y, p.z) - c.pos, z = dot(d, c.fwd)
        return Vec2(c.cx + c.f * dot(d, c.right) / z - 0.5, c.cy + c.fy * dot(d, c.down) / z - 0.5)
    }

    /// Front left, front right, back right, back left
    public var corners: [Vec2] {
        [Vec3(0, 0, 0), Vec3(size.width, 0, 0), Vec3(size.width, size.depth, 0), Vec3(0, size.depth, 0)].map(see)
    }

    /// The same camera as ARKit would report it. World in metres, y up, origin in the front left corner of the
    /// sheet, x along its front edge, so the far side of the sheet lies at negative z.
    public var pose: CameraPose {
        let c = frame
        func world(_ v: V) -> [Double] { [v.x, v.z, -v.y] }
        let columns = world(c.right) + [0] + world(-c.down) + [0] + world(-c.fwd) + [0] + world(c.pos / 100) + [1]
        return CameraPose(width: width, height: tall, fx: c.f, fy: c.fy, cx: c.cx - 0.5, cy: c.cy - 0.5, transform: columns)
    }
}

// MARK: - Shapes

private func paint(_ c: PieceColor) -> V {
    switch c {
    case .rot: return V(0.72, 0.05, 0.05)
    case .gelb: return V(0.9, 0.68, 0.04)
    case .gruen: return V(0.04, 0.42, 0.12)
    case .blau: return V(0.05, 0.14, 0.6)
    }
}
private let skin = V(0.72, 0.45, 0.33), pipWhite = V(0.85, 0.85, 0.85)
private let pips: [(Double, Double)] = [(0, 0), (-0.27, -0.27), (0.27, 0.27), (-0.27, 0.27), (0.27, -0.27)]

private struct Hit { var t: Double; var n, paint: V }

private struct Shape {
    enum Kind { case box(cos: Double, sin: Double, size: Double), ellipsoid(V), cone(r0: Double, r1: Double, h: Double), lying(cos: Double, sin: Double, r0: Double, r1: Double, h: Double) }
    var kind: Kind
    /// Middle of the box or ellipsoid, foot of the cone
    var at: V
    var paint: V
    /// Sphere around the shape, spares most rays the exact test
    var middle: V, radius2: Double
    /// Paint and radius of the pips of a die, as a share of its size
    var pip = pipWhite, pipSize = 0.09

    func hit(_ o: V, _ d: V) -> Hit? {
        let to = middle - o, along = dot(to, d), far = dot(to, to)
        if far > radius2 && (along < 0 || far - along * along / dot(d, d) > radius2) { return nil }
        switch kind {
        case let .box(c, s, size): return box(o, d, c, s, size)
        case let .ellipsoid(r): return ellipsoid(o, d, r)
        case let .cone(r0, r1, h): return cone(o, d, r0, r1, h)
        case let .lying(c, s, r0, r1, h):
            // Axes in which the axis of the cone points up
            func turn(_ v: V) -> V { V(-s * v.x + c * v.y, -v.z, c * v.x + s * v.y) }
            guard var hit = cone(turn(o - at) + at, turn(d), r0, r1, h, flat: true) else { return nil }
            hit.n = V(-s * hit.n.x + c * hit.n.z, c * hit.n.x + s * hit.n.z, -hit.n.y)
            return hit
        }
    }

    private func box(_ o: V, _ d: V, _ c: Double, _ s: Double, _ size: Double) -> Hit? {
        let h = size / 2, q = o - at
        let O = V(c * q.x + s * q.y, -s * q.x + c * q.y, q.z), D = V(c * d.x + s * d.y, -s * d.x + c * d.y, d.z)
        var t0 = 1e-4, t1 = Double.infinity, axis = -1
        for i in 0..<3 {
            var a = (-h - O[i]) / D[i], e = (h - O[i]) / D[i]
            if a > e { swap(&a, &e) }
            if a > t0 { t0 = a; axis = i }
            if e < t1 { t1 = e }
            if t0 > t1 { return nil }
        }
        if axis < 0 { return nil }
        let P = (O + t0 * D) / size
        var n = V.zero
        n[axis] = D[axis] > 0 ? -1 : 1
        let p = axis == 0 ? P.y : P.x, r = axis == 2 ? P.y : P.z
        // white pips, five on every face
        let pip = pips.contains { ($0.0 - p) * ($0.0 - p) + ($0.1 - r) * ($0.1 - r) < pipSize * pipSize }
        return Hit(t: t0, n: V(c * n.x - s * n.y, s * n.x + c * n.y, n.z), paint: pip ? self.pip : paint)
    }

    private func ellipsoid(_ o: V, _ d: V, _ r: V) -> Hit? {
        let O = (o - at) / r, D = d / r
        let a = dot(D, D), b = dot(O, D), q = b * b - a * (dot(O, O) - 1)
        if q < 0 { return nil }
        let t = (-b - q.squareRoot()) / a
        return t < 1e-4 ? nil : Hit(t: t, n: norm((O + t * D) / r), paint: paint)
    }

    /// Radius falls linearly from r0 on the table to r1 at height h
    private func cone(_ o: V, _ d: V, _ r0: Double, _ r1: Double, _ h: Double, flat: Bool = false) -> Hit? {
        let foot = flat ? at.z : 0
        let o = V(o.x, o.y, o.z - foot)
        let k = (r1 - r0) / h, ox = o.x - at.x, oy = o.y - at.y, R = r0 + k * o.z
        let a = d.x * d.x + d.y * d.y - k * d.z * k * d.z, b = ox * d.x + oy * d.y - R * k * d.z, c = ox * ox + oy * oy - R * R
        // The flat foot of a pawn that lies on its side
        if flat, d.z > 0, case let t = -o.z / d.z, t > 1e-4, (ox + t * d.x) * (ox + t * d.x) + (oy + t * d.y) * (oy + t * d.y) < r0 * r0 {
            return Hit(t: t, n: V(0, 0, -1), paint: paint)
        }
        let q = b * b - a * c
        if q < 0 { return nil }
        let t = (-b - q.squareRoot()) / a, z = o.z + t * d.z
        if t < 1e-4 || z < 0 || z > h { return nil }
        return Hit(t: t, n: norm(V(ox + t * d.x, oy + t * d.y, -k * (R + k * t * d.z))), paint: paint)
    }
}

private func shapes(_ things: [Thing], _ board: Board? = nil) -> [Shape] {
    let real = board != nil
    func paint(_ c: PieceColor) -> V {
        if c == .gelb, let y = board?.yellow { return V(y.x, y.y, y.z) }
        return RadarScene.paint(c)
    }
    func ball(_ c: V, _ r: V, _ p: V) -> Shape {
        let far = max(r.x, r.y, r.z)
        return Shape(kind: .ellipsoid(r), at: c, paint: p, middle: c, radius2: far * far * 1.001)
    }
    return things.flatMap { thing -> [Shape] in
        switch thing {
        case let .die(color, x, y, turn, size):
            let at = V(x, y, size / 2)
            var die = Shape(kind: .box(cos: cos(turn), sin: sin(turn), size: size), at: at, paint: paint(color), middle: at, radius2: size * size * 0.76)
            // Real ones: big white pips on red, black ones on yellow
            if real, color == .rot { die.pipSize = 0.13 }
            if real, color == .gelb { die.pip = V(0.03, 0.03, 0.03); die.pipSize = 0.08 }
            return [die]
        case let .pawn(color, x, y, height):
            let h = height * 0.72, p = paint(color)
            return [Shape(kind: .cone(r0: 0.62, r1: 0.28, h: h), at: V(x, y, 0), paint: p, middle: V(x, y, h / 2), radius2: h * h / 4 + 0.39),
                    ball(V(x, y, height * 0.8), V(0.45, 0.45, 0.45), p)]
        case let .fallen(color, x, y, turn):
            let c = cos(turn), s = sin(turn), p = paint(color), h = 1.8
            return [Shape(kind: .lying(cos: c, sin: s, r0: 0.62, r1: 0.28, h: h), at: V(x, y, 0.62), paint: p,
                          middle: V(x + c * h / 2, y + s * h / 2, 0.62), radius2: h * h / 4 + 0.39),
                    ball(V(x + 2 * c, y + 2 * s, 0.45), V(0.45, 0.45, 0.45), p)]
        case let .hand(x, y, lift):
            return [ball(V(x, y - 5, 2.2 + lift), V(4, 6, 1.8), skin)]
                + (0..<4).map { ball(V(x - 2.7 + Double($0) * 1.8, y + 2, 1.6 + lift), V(0.85, 4, 0.8), skin) }
        }
    }
}

private func nearest(_ o: V, _ d: V, _ all: UnsafeBufferPointer<Shape>) -> Hit? {
    var best: Hit?
    for s in all { if let h = s.hit(o, d), h.t < best?.t ?? .infinity { best = h } }
    return best
}

// MARK: - Pictures

public let wood = Vec3(0.5, 0.3, 0.14)

/// Picture of the scene as the sensor would deliver it. `table` is the paint of the table around the sheet.
/// With a `board` there is no sheet: the bare table with its shine fills the picture.
public func render(_ camera: SceneCamera, _ things: [Thing], light: Light = .day, noise: Double = 3, seed: Int = 1, exposure: Double = 1,
                   table paint: Vec3 = wood, board: Board? = nil) -> PixelImage {
    let W = camera.width, H = camera.tall, size = camera.size, c = camera.frame
    let L = norm(V(light.from.x, light.from.y, light.from.z)), lamp = V(light.tint[0], light.tint[1], light.tint[2]), tint = lamp * exposure
    let bare = V(paint.x, paint.y, paint.z)
    var rnd = SceneRandom(seed)
    var pixels = [UInt8](repeating: 255, count: W * H * 4)
    // gamma as a table: pow() for every channel of every pixel would take most of the time
    let steps = 8192.0, gamma = (0...8192).map { 255 * pow(Double($0) / steps, 1 / 2.2) }

    let shadow = board.map { V($0.shadowTint.x, $0.shadowTint.y, $0.shadowTint.z) } ?? V(1, 1, 1)
    shapes(things, board).withUnsafeBufferPointer { all in
        func shade(_ px: Double, _ py: Double) -> V {
            let d = c.ray(px, py)
            let table = d.z < 0 ? -c.pos.z / d.z : .infinity
            var hit: Hit
            if let h = nearest(c.pos, d, all), h.t <= table { hit = h } else {
                if table > 400 { return V(0.35, 0.33, 0.3) }
                let x = c.pos.x + table * d.x, y = c.pos.y + table * d.y
                let paper = board == nil && x >= 0 && y >= 0 && x <= size.width && y <= size.depth
                // the grain fades where a pixel covers several lines of it, otherwise the far table shows a false pattern
                let blur = 5 * table / c.f / -d.z, grain = 0.12 * exp(-blur * blur / 4) * sin(y * 5 + 2 * sin(x * 0.3))
                hit = Hit(t: table, n: V(0, 0, 1), paint: board?.wood(x, y, cover: 0.5 * table / c.f / -d.z)
                    ?? (paper ? V(0.88, 0.88, 0.88) : bare * (1 + grain)))
            }
            let P = c.pos + hit.t * d + hit.n * 1e-3
            /// Light that falls on a surface
            func fall(on P: V, _ n: V) -> V {
                let facing = dot(n, L), lit = facing > 0 && nearest(P, L, all) == nil ? facing : 0
                return (light.sky * (0.65 + 0.35 * n.z) * shadow + V(repeating: light.sun * lit)) * (1 - light.slope * min(1, max(0, P.x / size.width)))
            }
            let e = fall(on: P, hit.n)
            guard let board else { return hit.paint * e * tint }
            let D = norm(d), r = D - 2 * dot(D, hit.n) * hit.n, k = gloss(-dot(D, hit.n))
            // Pieces are mirrored as well: their colour runs on below the foot
            var seen = board.mirrored(P, r)
            if let other = nearest(P, r, all) { seen = other.paint * fall(on: P + other.t * r + other.n * 1e-3, other.n) * lamp }
            return hit.paint * e * tint + k * exposure * seen
        }
        for y in 0..<H { for x in 0..<W {
            let v = (shade(Double(x) + 0.25, Double(y) + 0.4) + shade(Double(x) + 0.75, Double(y) + 0.6)) / 2
            for j in 0..<3 {
                var out = gamma[Int(min(1, v[j]) * steps + 0.5)]
                if noise > 0 { out += noise * (-2 * log(1 - rnd.next())).squareRoot() * cos(6.2832 * rnd.next()) }
                pixels[(y * W + x) * 4 + j] = UInt8(min(255, max(0, out.rounded(.toNearestOrEven))))
            }
        } }
    }
    return PixelImage(width: W, height: H, pixels: pixels)
}

/// Depth of the scene in metres along the optical axis, same field of view as the picture.
/// 0 where nothing is hit within 5 m. Exact: tests add their own noise.
public func renderDepth(_ camera: SceneCamera, _ things: [Thing], width: Int = 256, height: Int = 192) -> DepthMap {
    let c = camera.frame
    var metres = [Float](repeating: 0, count: width * height)
    shapes(things).withUnsafeBufferPointer { all in
        for y in 0..<height { for x in 0..<width {
            let px = (Double(x) + 0.5) * Double(camera.width) / Double(width), py = (Double(y) + 0.5) * Double(camera.tall) / Double(height)
            let d = c.ray(px, py) // t is the depth along the optical axis
            let t = min(nearest(c.pos, d, all)?.t ?? .infinity, d.z < 0 ? -c.pos.z / d.z : .infinity)
            metres[y * width + x] = t < 500 ? Float(t / 100) : 0
        } }
    }
    return DepthMap(width: width, height: height, metres: metres, confidence: [UInt8](repeating: 2, count: width * height))
}
