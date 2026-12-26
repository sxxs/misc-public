import CoreGraphics
import Foundation
import ImageIO
import RadarTypes

public enum PictureReader {
    /// The bytes as they stand in the file. Drawing the picture into a context would convert its colours.
    public static func read(_ url: URL) -> PixelImage? {
        guard let source = CGImageSourceCreateWithURL(url as CFURL, nil), let picture = CGImageSourceCreateImageAtIndex(source, 0, nil),
              picture.bitsPerComponent == 8, picture.colorSpace?.model == .rgb, !picture.bitmapInfo.contains(.floatComponents),
              picture.byteOrderInfo == .orderDefault || picture.byteOrderInfo == .order32Big,
              let data = picture.dataProvider?.data as Data? else { return nil }
        let step = picture.bitsPerPixel / 8, first: Int
        switch picture.alphaInfo {
        case .none, .last, .premultipliedLast, .noneSkipLast: first = 0
        case .first, .premultipliedFirst, .noneSkipFirst: first = 1
        default: return nil
        }
        let w = picture.width, h = picture.height, row = picture.bytesPerRow
        guard step >= 3 + first, data.count >= row * (h - 1) + w * step else { return nil }
        var pixels = [UInt8](repeating: 255, count: w * h * 4)
        data.withUnsafeBytes { bytes in
            for y in 0..<h { for x in 0..<w { for c in 0..<3 { pixels[(y * w + x) * 4 + c] = bytes[y * row + x * step + first + c] } } }
        }
        return PixelImage(width: w, height: h, pixels: pixels)
    }

    static func write(_ picture: CGImage, to url: URL) -> Bool {
        guard let target = CGImageDestinationCreateWithURL(url as CFURL, "public.png" as CFString, 1, nil) else { return false }
        CGImageDestinationAddImage(target, picture, nil)
        return CGImageDestinationFinalize(target)
    }
}
