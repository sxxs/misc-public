import Foundation
import XCTest
import RadarScene
import RadarTypes
@testable import RadarVision
#if canImport(ImageIO)
import CoreGraphics
import ImageIO

/// A real photograph of four dice on a wooden table, taken upright with the main camera. It is private and stays out of
/// the repository: the path comes from WUERFELRADAR_FOTO, without it the test is skipped.
final class PhotoTests: XCTestCase {
    /// As ARKit would deliver it: the picture of the sensor, whatever the file says about its orientation
    private func load() throws -> PixelImage {
        guard let path = ProcessInfo.processInfo.environment["WUERFELRADAR_FOTO"] else { throw XCTSkip("WUERFELRADAR_FOTO is not set") }
        let source = try XCTUnwrap(CGImageSourceCreateWithURL(URL(fileURLWithPath: path) as CFURL, nil), "cannot be read")
        let image = try XCTUnwrap(CGImageSourceCreateImageAtIndex(source, 0, nil))
        var out = PixelImage(width: 960, height: 720, pixels: [UInt8](repeating: 255, count: 960 * 720 * 4))
        try out.pixels.withUnsafeMutableBytes { bytes in
            let space = try XCTUnwrap(image.colorSpace)
            let context = try XCTUnwrap(CGContext(data: bytes.baseAddress, width: 960, height: 720, bitsPerComponent: 8, bytesPerRow: 960 * 4, space: space, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue))
            context.interpolationQuality = .high
            context.draw(image, in: CGRect(x: 0, y: 0, width: 960, height: 720))
        }
        return out
    }

    /// Nobody measured where the phone was. From the sizes of the dice in the picture: 16 cm high, looking down by 34 degrees.
    private var pose: CameraPose {
        let c = cos(34 * Double.pi / 180), s = sin(34 * Double.pi / 180)
        return CameraPose(width: 960, height: 720, fx: 665, fy: 665, cx: 479.5, cy: 359.5, transform: [0, -c, s, 0, 1, 0, 0, 0, 0, s, c, 0, 0, 0.162, 0, 1])
    }

    func testFourDice() throws {
        let image = try load(), marks = findMarks(image, camera: pose, plane: truePlane, settings: settings)
        for m in marks { print(String(format: "photo: %@ hue %.0f saturation %.2f, %.1f x %.1f cm, score %.2f", m.color!.rawValue, m.hue, m.saturation, m.width, m.height, m.score)) }
        XCTAssertEqual(Set(marks.prefix(4).map(\.color)).count, 4)
        let field = try placeField(marks: Array(marks.prefix(4)), camera: pose, plane: truePlane, quarterTurns: 1).get()
        print("photo: field \(field.outline.map { String(format: "%.1f|%.1f", $0.x, $0.y) })")
        XCTAssertEqual(field.marks.map(\.color), [.gelb, .gruen, .blau, .rot])
        let view = SheetView(sheet: field.sheet, camera: pose)
        var look = TableLook(field: field)
        for _ in 0..<3 { look.add(image, view: view, field: field) }
        for l in [nil, look] {
            let eyes = FrameEyes(image: image, depth: nil, view: view, field: field, look: l)
            for colors in [nil, field.learned] {
                let seen = eyes.look(colors: colors, settings: settings)
                XCTAssertEqual(seen.pieces, []); XCTAssertFalse(seen.blocked)
            }
            XCTAssertLessThan(try XCTUnwrap(eyes.drift()), 0.3)
        }
        XCTAssertNil(realign(field: field, image: image, camera: pose, look: look))

        // The same table with the dice as pieces, in a field around them
        let w = field.sheet.size.width, d = field.sheet.size.depth
        let around = Field(kind: .table, sheet: field.sheet, outline: [Vec2(-3, -2), Vec2(w + 3, -2), Vec2(w + 3, d + 6), Vec2(-3, d + 6)])
        for colors in [nil, field.learned] {
            let seen = detectOnTable(image, view, around, nil, nil, colors, settings)
            XCTAssertEqual(seen.pieces.count, 4); XCTAssertEqual(seen.odd.count, 0)
            for p in seen.pieces { XCTAssertLessThan(field.marks.map { distance($0.at, Vec2(p.x, p.y)) }.min()!, 0.4) }
        }
    }

    /// Numbers of the wood for the ray tracer
    func testWoodOfThePhoto() throws {
        func numbers(_ image: PixelImage, _ pose: CameraPose, _ size: SheetSize) -> String {
            let view = SheetView(sheet: trueSheet(size), camera: pose)
            var hues: [Double] = [], sats: [Double] = [], tops: [Double] = []
            for y in stride(from: 0, to: 720, by: 3) { for x in stride(from: 0, to: 960, by: 3) {
                guard let p = view.toSheet(Vec2(Double(x), Double(y))), p.x > 0, p.y > 0, p.x < size.width, p.y < size.depth else { continue }
                let i = (y * 960 + x) * 4, r = Double(image.pixels[i]), g = Double(image.pixels[i + 1]), b = Double(image.pixels[i + 2]), top = max(r, g, b)
                hues.append(hue(r, g, b)); sats.append((top - min(r, g, b)) / max(1, top)); tops.append(top)
            } }
            func q(_ l: [Double]) -> String { let s = l.sorted(); return [0.02, 0.5, 0.98].map { String(format: "%.2f", s[Int($0 * Double(s.count - 1))]) }.joined(separator: " ") }
            return "hue \(q(hues)), saturation \(q(sats)), brightness \(q(tops)), \(Int(100 * Double(sats.filter { $0 > 0.35 }.count) / Double(sats.count))) % above 0.35"
        }
        // Between the dice
        var under = pose
        under.transform[12] += 0.05; under.transform[14] += 0.17
        print("photo:     \(numbers(try load(), under, SheetSize(width: 10, depth: 14)))")
        let size = SheetSize(width: 26, depth: 20), c = lean(height: 20, dist: 18, size: size, f: 0.72, aim: 0.45)
        print("ray traced: \(numbers(render(c, [], board: Board()), c.pose, size))")
    }
}
#endif
