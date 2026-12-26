// Where the camera stands and where the sheet lies. Three systems of axes meet here and nowhere else:
//   world    m, y up, as ARKit reports the camera
//   optical  m, origin in the lens, x right and y down in the sensor image, z along the view
//   sheet    cm, x right, y away from the player, z up, origin front left

import Foundation
import RadarTypes

typealias V = SIMD3<Double>

@inline(__always) func dot(_ a: V, _ b: V) -> Double { a.x * b.x + a.y * b.y + a.z * b.z }
func cross(_ a: V, _ b: V) -> V { V(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x) }
func length(_ a: V) -> Double { dot(a, a).squareRoot() }
func unit(_ a: V) -> V { a / length(a) }

extension V { init(_ v: Vec3) { self.init(v.x, v.y, v.z) } }
extension Vec3 { init(_ v: V) { self.init(v.x, v.y, v.z) } }

/// World <-> optical axes <-> pixels. ARKit's camera has y up and looks along -z: both signs turn here.
struct Lens {
    let camera: CameraPose
    /// The optical axes in the world
    let right, down, forward: V
    let position: V

    init(_ camera: CameraPose) {
        let m = camera.transform
        precondition(m.count == 16, "transform needs 16 values, column by column")
        self.camera = camera
        right = V(m[0], m[1], m[2])
        down = -V(m[4], m[5], m[6])
        forward = -V(m[8], m[9], m[10])
        position = V(m[12], m[13], m[14])
    }

    func turnToOptical(_ v: V) -> V { V(dot(v, right), dot(v, down), dot(v, forward)) }
    func turnToWorld(_ v: V) -> V { v.x * right + v.y * down + v.z * forward }
    func toWorld(_ p: V) -> V { position + turnToWorld(p) }

    /// Point at depth 1 that is seen in this pixel
    func ray(_ p: Vec2) -> V { V((p.x - camera.cx) / camera.fx, (p.y - camera.cy) / camera.fy, 1) }
}

public extension CameraPose {
    /// The same camera with its picture scaled. Pixels count from the centre of the upper left one, so the half pixel
    /// has to be taken along.
    func scaled(toWidth w: Int, height h: Int) -> CameraPose {
        let kx = Double(w) / Double(width), ky = Double(h) / Double(height)
        return CameraPose(width: w, height: h, fx: fx * kx, fy: fy * ky, cx: (cx + 0.5) * kx - 0.5, cy: (cy + 0.5) * ky - 0.5, transform: transform)
    }
}

/// 3 x 3 matrix, row by row
struct Matrix3 {
    var m: [Double]

    /// Homogeneous coordinates of the image of (x, y)
    @inline(__always) func apply(_ x: Double, _ y: Double) -> V {
        V(m[0] * x + m[1] * y + m[2], m[3] * x + m[4] * y + m[5], m[6] * x + m[7] * y + m[8])
    }

    var inverse: Matrix3? {
        let (a, b, c, d, e, f, g, h, i) = (m[0], m[1], m[2], m[3], m[4], m[5], m[6], m[7], m[8])
        let A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, det = a * A + b * B + c * C
        if det == 0 || !det.isFinite { return nil }
        return Matrix3(m: [A, c * h - b * i, b * f - c * e, B, a * i - c * g, c * d - a * f, C, b * g - a * h, a * e - b * d].map { $0 / det })
    }
}

/// Solves n linear equations by elimination; every row holds n coefficients and the right side
func solve(_ rows: [[Double]]) -> [Double]? {
    var a = rows
    let n = a.count
    for c in 0..<n {
        let p = (c..<n).max { abs(a[$0][c]) < abs(a[$1][c]) }!
        if abs(a[p][c]) < 1e-12 { return nil }
        a.swapAt(c, p)
        for r in 0..<n where r != c {
            let k = a[r][c] / a[c][c]
            if k != 0 { for j in c...n { a[r][j] -= k * a[c][j] } }
        }
    }
    return (0..<n).map { a[$0][n] / a[$0][$0] }
}

/// Matrix that maps four points to four points
func homography(from: [Vec2], to: [Vec2]) -> Matrix3? {
    var rows: [[Double]] = []
    for (p, q) in zip(from, to) {
        rows.append([p.x, p.y, 1, 0, 0, 0, -q.x * p.x, -q.x * p.y, q.x])
        rows.append([0, 0, 0, p.x, p.y, 1, -q.y * p.x, -q.y * p.y, q.y])
    }
    return solve(rows).map { Matrix3(m: $0 + [1]) }
}

/// Where a sheet lies in the world
public struct Sheet: Equatable, Sendable {
    public var size: SheetSize
    /// Front left corner, m
    public var origin: Vec3
    /// Unit vectors
    public var right, back, up: Vec3
    public init(size: SheetSize, origin: Vec3, right: Vec3, back: Vec3, up: Vec3) {
        self.size = size; self.origin = origin; self.right = right; self.back = back; self.up = up
    }
}

/// One sheet seen by one camera
public struct SheetView: Sendable {
    public let sheet: Sheet
    public let camera: CameraPose
    /// Place of the lens in sheet coordinates, cm
    public let cameraOnSheet: Vec3

    /// Sheet coordinates to homogeneous pixels: columns for x, y, z and the origin; third row is the depth in m
    private let px, py, pz, p0: V
    /// Homogeneous pixels to the sheet plane; the third value is positive for everything in front of the camera
    let toPlane: Matrix3
    /// Sheet axes in optical axes, to place depth points
    private let axisX, axisY, axisZ: V

    public init(sheet: Sheet, camera: CameraPose) {
        self.sheet = sheet; self.camera = camera
        let lens = Lens(camera), c = camera
        axisX = lens.turnToOptical(V(sheet.right)); axisY = lens.turnToOptical(V(sheet.back)); axisZ = lens.turnToOptical(V(sheet.up))
        let o = lens.turnToOptical(V(sheet.origin) - lens.position)
        func pixels(_ v: V) -> V { V(c.fx * v.x + c.cx * v.z, c.fy * v.y + c.cy * v.z, v.z) }
        px = pixels(axisX / 100); py = pixels(axisY / 100); pz = pixels(axisZ / 100); p0 = pixels(o)
        // A camera exactly in the plane of the sheet sees no plane at all: every point is then "not on the sheet"
        toPlane = Matrix3(m: [px.x, py.x, p0.x, px.y, py.y, p0.y, px.z, py.z, p0.z]).inverse ?? Matrix3(m: [0, 0, 0, 0, 0, 0, 0, 0, -1])
        cameraOnSheet = Vec3(-100 * dot(o, axisX), -100 * dot(o, axisY), -100 * dot(o, axisZ))
    }

    /// Pixel of a point in sheet coordinates (cm), also outside the picture; nil behind the camera
    public func toImage(_ x: Double, _ y: Double, _ z: Double = 0) -> Vec2? {
        let h = x * px + y * py + z * pz + p0
        return h.z > 1e-3 ? Vec2(h.x / h.z, h.y / h.z) : nil
    }

    /// Where the line of sight through a pixel meets the plane of the sheet, cm; nil above the horizon
    public func toSheet(_ p: Vec2) -> Vec2? {
        let h = toPlane.apply(p.x, p.y)
        return h.z > 1e-9 ? Vec2(h.x / h.z, h.y / h.z) : nil
    }

    /// Sheet coordinates (cm) of what is seen in a pixel at a depth in m
    func point(_ p: Vec2, depth: Double) -> V {
        let q = V((p.x - camera.cx) / camera.fx, (p.y - camera.cy) / camera.fy, 1) * depth * 100
        return V(cameraOnSheet) + V(dot(q, axisX), dot(q, axisY), dot(q, axisZ))
    }

    /// Front left, front right, back right, back left; nil for a corner behind the camera
    var corners: [Vec2?] {
        [toImage(0, 0), toImage(sheet.size.width, 0), toImage(sheet.size.width, sheet.size.depth), toImage(0, sheet.size.depth)]
    }

    /// Direction from the middle of the sheet to the camera, degrees above the table
    public var angle: Double {
        let dx = cameraOnSheet.x - sheet.size.width / 2, dy = cameraOnSheet.y - sheet.size.depth / 2
        return atan2(cameraOnSheet.z, (dx * dx + dy * dy).squareRoot()) * 180 / .pi
    }

    public var wholeSheetVisible: Bool { sees(rim: 0) }

    /// All of the sheet is in the picture, except perhaps a rim of so many cm
    public func sees(rim: Double) -> Bool {
        let s = sheet.size
        return [(rim, rim), (s.width - rim, rim), (s.width - rim, s.depth - rim), (rim, s.depth - rim)].allSatisfy { x, y in
            guard let c = toImage(x, y) else { return false }
            return c.x >= -0.5 && c.y >= -0.5 && c.x <= Double(camera.width) - 0.5 && c.y <= Double(camera.height) - 0.5
        }
    }
}

/// Sensor image fitted into a view after clockwise quarter turns. Image points count from the centre of the upper
/// left pixel, view points from the upper left corner of the view.
public struct PictureMapping: Equatable, Sendable {
    public let imageWidth, imageHeight, viewWidth, viewHeight: Double
    /// 0 to 3, clockwise
    public let quarterTurns: Int
    /// View points per image pixel
    public let scale: Double

    public init(imageWidth: Double, imageHeight: Double, viewWidth: Double, viewHeight: Double, quarterTurns: Int) {
        self.imageWidth = imageWidth; self.imageHeight = imageHeight; self.viewWidth = viewWidth; self.viewHeight = viewHeight
        let turns = ((quarterTurns % 4) + 4) % 4
        self.quarterTurns = turns
        let w = turns % 2 == 0 ? imageWidth : imageHeight, h = turns % 2 == 0 ? imageHeight : imageWidth
        scale = w > 0 && h > 0 ? min(viewWidth / w, viewHeight / h) : 1
    }

    /// From the middle of the picture to the middle of the view, so only the direction has to be turned
    public func toView(_ p: Vec2) -> Vec2 {
        let t = turned(Vec2(p.x + 0.5 - imageWidth / 2, p.y + 0.5 - imageHeight / 2), quarterTurns)
        return Vec2(viewWidth / 2 + t.x * scale, viewHeight / 2 + t.y * scale)
    }

    public func toImage(_ p: Vec2) -> Vec2 {
        guard scale > 0 else { return Vec2(0, 0) }
        let t = turned(Vec2((p.x - viewWidth / 2) / scale, (p.y - viewHeight / 2) / scale), 4 - quarterTurns)
        return Vec2(t.x + imageWidth / 2 - 0.5, t.y + imageHeight / 2 - 0.5)
    }

    private func turned(_ p: Vec2, _ turns: Int) -> Vec2 {
        switch turns % 4 {
        case 1: return Vec2(-p.y, p.x)
        case 2: return Vec2(-p.x, -p.y)
        case 3: return Vec2(p.y, -p.x)
        default: return p
        }
    }
}
