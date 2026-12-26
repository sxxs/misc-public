import CoreGraphics
import Foundation
import ImageIO
import RadarTypes
import UniformTypeIdentifiers

enum PictureFile {
    static func cgImage(_ image: PixelImage) -> CGImage? {
        guard image.width > 0, image.height > 0, image.pixels.count == image.width * image.height * 4,
              let data = CGDataProvider(data: Data(image.pixels) as CFData),
              let space = CGColorSpace(name: CGColorSpace.sRGB) else { return nil }
        return CGImage(width: image.width, height: image.height, bitsPerComponent: 8, bitsPerPixel: 32,
                       bytesPerRow: image.width * 4, space: space,
                       bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.noneSkipLast.rawValue),
                       provider: data, decode: nil, shouldInterpolate: false, intent: .defaultIntent)
    }

    // Written from bare pixels, so there is nothing about place, time or device that could slip in

    static func jpeg(_ image: PixelImage) -> Data? { encode(image, .jpeg, [kCGImageDestinationLossyCompressionQuality: 0.95]) }

    /// Without loss: the recognition finds exactly the same in it
    static func png(_ image: PixelImage) -> Data? { encode(image, .png, [:]) }

    private static func encode(_ image: PixelImage, _ type: UTType, _ options: [CFString: Any]) -> Data? {
        let data = NSMutableData()
        guard let picture = cgImage(image),
              let target = CGImageDestinationCreateWithData(data, type.identifier as CFString, 1, nil) else { return nil }
        CGImageDestinationAddImage(target, picture, options as CFDictionary)
        return CGImageDestinationFinalize(target) ? data as Data : nil
    }
}
