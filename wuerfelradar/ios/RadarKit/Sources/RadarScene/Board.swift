import Foundation
import RadarTypes

/// A lacquered table of glued planks, without any paper on it. A window behind it is mirrored in the lacquer: that light
/// comes on top of the colour of the wood, is bluish, and moves when window, sun or camera move.
public struct Board: Equatable, Sendable {
    /// Middle colour, linear
    public var paint = Vec3(0.55, 0.38, 0.165)
    /// Chooses planks and grain
    public var seed = 1
    /// Width of a plank, cm, and the direction the planks run in, radians
    public var plank = 4.2, turn = 0.45
    /// How strongly planks and grain differ from the middle colour
    public var contrast = 1.0
    public var window: Window? = Window()
    /// What reaches the shadows comes from the window, too
    public var shadowTint = Vec3(0.94, 1.0, 1.1)
    /// Paint of the yellow pieces: the hard colour on wood, from lemon to orange
    public var yellow = Vec3(0.84, 0.67, 0.02)

    public struct Window: Equatable, Sendable {
        /// Left and right side, lower and upper edge, distance behind the front edge of the field, cm
        public var x0 = 40.0, x1 = 130.0, z0 = 75.0, z1 = 190.0, y = 260.0
        public var light = Vec3(0.75, 1.0, 1.5)
        /// Width of the blurred rim, cm in the plane of the window
        public var soft = 45.0
        public init() {}
    }

    public init() {}

    // MARK: Used by the ray tracer

    /// Paint of the wood at a point; `cover` is how many cm a pixel spans there: fine grain fades
    func wood(_ x: Double, _ y: Double, cover: Double) -> V {
        let c = cos(turn), s = sin(turn), along = c * x + s * y, across = -s * x + c * y
        let row = (across / plank).rounded(.down), shift = 40 * hash(Int(row), 7), long = 38 + 25 * hash(Int(row), 8)
        let piece = ((along + shift) / long).rounded(.down), id = Int(row) &* 131 &+ Int(piece) &* 17
        let tone = 2 * hash(id, 1) - 1, warmth = 2 * hash(id, 2) - 1
        func fade(_ width: Double) -> Double { exp(-(cover / width) * (cover / width)) }
        // Streaks along the plank: broad bands, then pores
        let bands = 2 * smooth(across / 0.7 + 40 * hash(id, 3), along / 14, id) - 1
        let pores = 2 * smooth(across / 0.09 + 90 * hash(id, 4), along / 2.2, id &+ 5) - 1
        var g = 0.24 * tone + 0.26 * bands * fade(0.7) + 0.4 * min(0, pores + 0.1) * fade(0.12) + 0.05
        // The joint between two planks: often a pale line of glue
        let edge = across - row * plank
        if edge < 0.07 { g += (hash(id, 6) > 0.6 ? 0.35 : -0.25) * fade(0.12) }
        g *= contrast
        let w = 0.07 * warmth * contrast
        // Darker wood is more saturated
        return V(paint.x * exp(0.9 * g), paint.y * exp(1.08 * g - 0.55 * w), paint.z * exp(2 * g - 2.6 * w))
    }

    /// Light of the window seen in a mirror: `at` cm, `d` direction after the reflection
    func mirrored(_ at: V, _ d: V) -> V {
        guard let window, d.y > 1e-3 else { return .zero }
        let t = (window.y - at.y) / d.y, x = at.x + t * d.x, z = at.z + t * d.z
        func side(_ v: Double) -> Double { let k = min(1, max(0, v / window.soft + 0.5)); return k * k * (3 - 2 * k) }
        return side(x - window.x0) * side(window.x1 - x) * side(z - window.z0) * side(window.z1 - z) * V(window.light.x, window.light.y, window.light.z)
    }
}

/// Share of the light that lacquer throws back, by the cosine of the angle to the normal
func gloss(_ cosine: Double) -> Double { 0.04 + 0.96 * pow(1 - min(1, max(0, cosine)), 5) }

private func hash(_ a: Int, _ b: Int) -> Double {
    var h = UInt64(bitPattern: Int64(a &* 73_856_093 ^ b &* 19_349_663)) &* 0x9e37_79b9_7f4a_7c15
    h = (h ^ (h >> 31)) &* 0xbf58_476d_1ce4_e5b9
    return Double((h ^ (h >> 29)) >> 11) / 9_007_199_254_740_992
}

/// Smooth noise from 0 to 1
private func smooth(_ x: Double, _ y: Double, _ seed: Int) -> Double {
    let ix = x.rounded(.down), iy = y.rounded(.down), a = x - ix, b = y - iy
    let u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b)
    func at(_ i: Double, _ j: Double) -> Double { hash(Int(ix + i) &* 7919 &+ Int(iy + j), seed) }
    return (at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v
}

/// Depth as LiDAR reports it at 25 to 40 cm: small things are smeared, every value scatters, and the whole surface is a
/// little wavy. `cm` is the scatter of the heights above the table.
public func roughDepth(_ depth: DepthMap, _ camera: SceneCamera, cm: Double = 0.2, seed: Int = 1) -> DepthMap {
    let w = depth.width, h = depth.height, r = 2
    var out = depth, random = SceneRandom(seed)
    let phase = (0..<4).map { _ in random.next(0, 6.28) }, frame = camera.frame
    for y in 0..<h { for x in 0..<w where depth.metres[y * w + x] > 0 {
        var sum: Float = 0, n: Float = 0
        for yy in max(0, y - r)...min(h - 1, y + r) { for xx in max(0, x - r)...min(w - 1, x + r) where depth.metres[yy * w + xx] > 0 {
            sum += depth.metres[yy * w + xx]; n += 1
        } }
        let d = frame.ray((Double(x) + 0.5) * Double(camera.width) / Double(w), (Double(y) + 0.5) * Double(camera.tall) / Double(h))
        let noise = 0.85 * (-2 * log(1 - random.next())).squareRoot() * cos(6.2832 * random.next())
        let wave = 0.4 * (sin(Double(x) / 31 + phase[0]) * sin(Double(y) / 23 + phase[1]) + sin(Double(x) / 12 + phase[2]) * sin(Double(y) / 15 + phase[3]))
        // A step along the ray changes the height by its slope
        out.metres[y * w + x] = sum / n + Float(cm / 100 * (noise + wave) / max(0.15, abs(d.z)))
    } }
    return out
}
