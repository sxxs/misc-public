import CoreGraphics
import Foundation
import RadarTypes
import RadarVision
import Vision

/// Finds an empty sheet in the unturned working image
enum CornerFinder {
    /// Vision misses the corners by up to 6 px, the paper edges lie within this distance
    static let reach = 10.0

    /// With the `plane` of the table the sheet may have any size, without it only A4 can be checked. `camera` nil while
    /// nothing is known about its pose; then nothing is checked.
    static func find(in image: PixelImage, camera: CameraPose?, plane: TablePlane?) -> [Vec2]? {
        var best: (corners: [Vec2], score: Double)?
        for raw in candidates(in: image) + (camera.map { fromAbove(image, $0) } ?? []) {
            let refined = refineCorners(raw, image: image, reach: reach)
            // A line that ran along a wrong edge is worse than the first guess
            let good = refined.count == 4 && zip(raw, refined).allSatisfy { hypot($0.x - $1.x, $0.y - $1.y) <= 2 * reach }
            let corners = good ? refined : raw
            guard let paper = paperScore(corners, in: image) else { continue }
            var score = paper
            if let camera, let plane {
                guard case .success = placeField(corners: corners, kind: .paper, camera: camera, plane: plane) else { continue }
            } else if let camera {
                switch placeSheet(corners: corners, camera: camera, size: nil) {
                case .success(let fit): score /= 1 + fit.error / 3
                case .failure: continue
                }
            }
            if score > (best?.score ?? 0) { best = (corners, score) }
        }
        // Close to the rim of the picture nobody can tell whether the sheet goes on outside. No answer then, not the second best.
        let rim = 0.02 * Double(max(image.width, image.height))
        return best.flatMap { best in
            best.corners.allSatisfy {
                $0.x >= rim && $0.y >= rim && $0.x <= Double(image.width - 1) - rim && $0.y <= Double(image.height - 1) - rim
            } ? best.corners : nil
        }
    }

    static func candidates(in image: PixelImage, square: Bool = false) -> [[Vec2]] {
        guard let picture = PictureFile.cgImage(image) else { return [] }
        let request = VNDetectRectanglesRequest()
        // Seen flat, a sheet is anything but a rectangle; seen from above it is one
        request.minimumAspectRatio = square ? 0.55 : 0.05
        request.maximumAspectRatio = square ? 0.9 : 1
        request.quadratureTolerance = square ? 15 : 45
        request.minimumSize = 0.1
        request.maximumObservations = 8
        request.minimumConfidence = 0.3
        do { try VNImageRequestHandler(cgImage: picture, orientation: .up).perform([request]) } catch { return [] }
        return (request.results ?? []).map { found in
            [found.bottomLeft, found.bottomRight, found.topRight, found.topLeft].map {
                pixel($0, width: image.width, height: image.height)
            }
        }
    }

    /// From a phone that leans on a glass Vision misses the far corners. Gravity is known, so the picture can be turned
    /// into a view of the table from straight above, in units of the unknown height of the camera.
    static func fromAbove(_ image: PixelImage, _ camera: CameraPose) -> [[Vec2]] {
        [2.5, 4, 5.5, 7.5].flatMap { depth -> [[Vec2]] in
            guard let table = TableView(image: image, camera: camera, depth: depth) else { return [] }
            return candidates(in: table.draw(image), square: true).compactMap { corners in
                let back = corners.compactMap { table.toImage($0.x, $0.y) }
                return back.count == 4 ? back : nil
            }
        }
    }

    struct TableView {
        private static let side = 800
        private let camera: CameraPose
        /// Picture of the table from above to homogeneous camera axes, column by column
        private var a = SIMD3<Double>(), b = SIMD3<Double>(), c = SIMD3<Double>()

        /// `depth`: how far the view reaches, in heights of the camera; nil if nothing of the table is seen
        init?(image: PixelImage, camera: CameraPose, depth: Double) {
            self.camera = camera
            let m = camera.transform
            guard m.count == 16 else { return nil }
            // World axes seen by the camera: rows of the rotation
            let x = SIMD3(m[0], m[4], m[8]), y = SIMD3(m[1], m[5], m[9]), z = SIMD3(m[2], m[6], m[10])
            // What is seen of the table 1 below the camera, limited to `depth`
            var low = SIMD2(repeating: Double.infinity), high = SIMD2(repeating: -Double.infinity)
            for i in 0...16 { for j in 0...12 {
                let px = Double(i) / 16 * Double(image.width - 1), py = Double(j) / 12 * Double(image.height - 1)
                let ray = SIMD3((px - camera.cx) / camera.fx, -(py - camera.cy) / camera.fy, -1)
                let down = -(ray * y).sum()
                guard down > 0 else { continue }
                let p = SIMD2((ray * x).sum(), (ray * z).sum()) / down
                guard (p * p).sum() <= depth * depth else { continue }
                low = pointwiseMin(low, p); high = pointwiseMax(high, p)
            } }
            let extent = max(high.x - low.x, high.y - low.y)
            guard extent.isFinite, extent > 0 else { return nil }
            let step = extent / Double(Self.side)
            a = x * step; b = z * step; c = x * low.x + z * low.y - y
        }

        func toImage(_ u: Double, _ v: Double) -> Vec2? {
            let p = a * u + b * v + c
            guard p.z < -1e-6 else { return nil }
            return Vec2(camera.cx - camera.fx * p.x / p.z, camera.cy + camera.fy * p.y / p.z)
        }

        /// Plain numbers and nearest pixels: this also has to be bearable in a debug build
        func draw(_ image: PixelImage) -> PixelImage {
            let side = Self.side, w = image.width, right = Double(w - 1), bottom = Double(image.height - 1)
            let fx = camera.fx, fy = camera.fy, cx = camera.cx, cy = camera.cy
            let ax = a.x, ay = a.y, az = a.z
            var pixels = [UInt8](repeating: 0, count: side * side * 4)
            image.pixels.withUnsafeBytes { from in
                pixels.withUnsafeMutableBytes { to in
                    let source = from.bindMemory(to: UInt32.self), target = to.bindMemory(to: UInt32.self)
                    var o = 0, v = 0
                    while v < side {
                        let row = b * Double(v) + c
                        var px = row.x, py = row.y, pz = row.z, u = 0
                        while u < side {
                            if pz < -1e-6 {
                                let x = cx - fx * px / pz, y = cy + fy * py / pz
                                if x >= 0, y >= 0, x <= right, y <= bottom { target[o] = source[Int(y + 0.5) * w + Int(x + 0.5)] }
                            }
                            px += ax; py += ay; pz += az
                            u += 1; o += 1
                        }
                        v += 1
                    }
                }
            }
            return PixelImage(width: side, height: side, pixels: pixels)
        }
    }

    /// Vision counts from 0 to 1 between the outer edges, from the lower left; pixel (0, 0) is the centre of the upper left one
    static func pixel(_ p: CGPoint, width: Int, height: Int) -> Vec2 {
        Vec2(Double(p.x) * Double(width) - 0.5, (1 - Double(p.y)) * Double(height) - 0.5)
    }

    /// Bright, even and large is good, brighter than its surroundings is better. nil: this is no empty sheet.
    static func paperScore(_ c: [Vec2], in image: PixelImage) -> Double? {
        guard c.count == 4 else { return nil }
        // u and v from 0 to 1 inside, beyond that outside
        func at(_ u: Double, _ v: Double) -> (value: Double, saturation: Double)? {
            let x = (c[0].x * (1 - u) + c[1].x * u) * (1 - v) + (c[3].x * (1 - u) + c[2].x * u) * v
            let y = (c[0].y * (1 - u) + c[1].y * u) * (1 - v) + (c[3].y * (1 - u) + c[2].y * u) * v
            let px = Int(x.rounded()), py = Int(y.rounded())
            guard px >= 0, py >= 0, px < image.width, py < image.height else { return nil }
            let i = (py * image.width + px) * 4, rgb = image.pixels[i..<i + 3]
            let high = Double(rgb.max()!), low = Double(rgb.min()!)
            return (high / 255, high > 0 ? (high - low) / high : 0)
        }
        func median(_ v: [Double]) -> Double { v.sorted()[v.count / 2] }

        let steps = (0..<12).map { 0.08 + 0.84 * Double($0) / 11 }
        let inside = steps.flatMap { v in steps.compactMap { at($0, v) } }
        guard inside.count > 100 else { return nil }
        let value = median(inside.map(\.value)), saturation = median(inside.map(\.saturation))
        guard value > 0.3, saturation < 0.5 else { return nil }
        let even = Double(inside.filter { abs($0.value - value) < 0.25 * value }.count) / Double(inside.count)
        // Across every edge paper has to become table, and the weakest side counts: a shape that is too small has paper
        // on both sides of an edge, one that is too large has table there
        let across: [(Double) -> [(value: Double, saturation: Double)?]] = [
            { d in steps.map { at($0, d) } }, { d in steps.map { at($0, 1 - d) } },
            { d in steps.map { at(d, $0) } }, { d in steps.map { at(1 - d, $0) } }]
        let contrast = across.map { side -> Double in
            let paper = side(0.04).compactMap { $0?.value }, table = side(-0.04).compactMap { $0?.value }
            return paper.isEmpty || table.isEmpty ? 0 : min(1, max(0, (median(paper) - median(table)) / value))
        }.min()!

        var twice = 0.0
        for i in 0..<4 { let a = c[i], b = c[(i + 1) % 4]; twice += a.x * b.y - b.x * a.y }
        let share = abs(twice) / 2 / Double(image.width * image.height)
        return value * (1 - 0.5 * saturation) * even * even * (0.1 + contrast) * share.squareRoot()
    }
}
