import Accelerate
import CoreVideo
import RadarTypes

/// How the two planes of a camera picture become RGB. Shared by the working image and the preview.
struct YCbCrRule: Equatable {
    /// 16 for video range, 0 for full range; chroma is centred at 128 in both
    var blackLevel: Double
    var luma: Double
    var redFromCr, greenFromCb, greenFromCr, blueFromCb: Double

    init(kr: Double, kb: Double, videoRange: Bool) {
        let kg = 1 - kr - kb, c = videoRange ? 255.0 / 224 : 1
        blackLevel = videoRange ? 16 : 0
        luma = videoRange ? 255.0 / 219 : 1
        redFromCr = 2 * (1 - kr) * c
        blueFromCb = 2 * (1 - kb) * c
        greenFromCb = -2 * (1 - kb) * kb / kg * c
        greenFromCr = -2 * (1 - kr) * kr / kg * c
    }

    /// nil if the buffer is not 8 bit YCbCr in two planes. ARKit delivers full range with the matrix of BT.601.
    init?(_ buffer: CVPixelBuffer) {
        let video: Bool
        switch CVPixelBufferGetPixelFormatType(buffer) {
        case kCVPixelFormatType_420YpCbCr8BiPlanarFullRange, kCVPixelFormatType_422YpCbCr8BiPlanarFullRange,
             kCVPixelFormatType_444YpCbCr8BiPlanarFullRange: video = false
        case kCVPixelFormatType_420YpCbCr8BiPlanarVideoRange, kCVPixelFormatType_422YpCbCr8BiPlanarVideoRange,
             kCVPixelFormatType_444YpCbCr8BiPlanarVideoRange: video = true
        default: return nil
        }
        let name = CVBufferCopyAttachment(buffer, kCVImageBufferYCbCrMatrixKey, nil) as? String
        if name == kCVImageBufferYCbCrMatrix_ITU_R_709_2 as String { self.init(kr: 0.2126, kb: 0.0722, videoRange: video) }
        else if name == kCVImageBufferYCbCrMatrix_ITU_R_2020 as String { self.init(kr: 0.2627, kb: 0.0593, videoRange: video) }
        else { self.init(kr: 0.299, kb: 0.114, videoRange: video) }
    }
}

/// Copies a camera picture as RGBA in any size. Keeps its buffers, so use one instance from one queue only.
final class PixelCopy {
    enum Trouble: Error, Equatable {
        case format(OSType)
        case unreadable
        case vImage(Int)
    }

    private final class Plane {
        let width, height, rowBytes: Int
        let memory: UnsafeMutableRawPointer
        init(width: Int, height: Int) {
            self.width = width; self.height = height
            rowBytes = (width + 63) / 64 * 64
            memory = .allocate(byteCount: rowBytes * height, alignment: 64)
        }
        deinit { memory.deallocate() }
        var buffer: vImage_Buffer {
            vImage_Buffer(data: memory, height: vImagePixelCount(height), width: vImagePixelCount(width), rowBytes: rowBytes)
        }
    }

    private var planes: [String: Plane] = [:]
    private var scratch: UnsafeMutableRawPointer?
    private var scratchSize = 0
    deinit { scratch?.deallocate() }

    static func size(width: Int, height: Int, longSide: Int) -> (width: Int, height: Int) {
        let long = max(width, height)
        guard long > longSide else { return (width, height) }
        let k = Double(longSide) / Double(long)
        return (Int((Double(width) * k).rounded()), Int((Double(height) * k).rounded()))
    }

    /// Never enlarges. Luma and chroma are brought to the final size before they meet, which keeps the full
    /// resolution of the chroma plane when the picture is halved.
    func image(from source: CVPixelBuffer, longSide: Int) throws -> PixelImage {
        guard let rule = YCbCrRule(source), CVPixelBufferGetPlaneCount(source) == 2 else {
            throw Trouble.format(CVPixelBufferGetPixelFormatType(source))
        }
        guard CVPixelBufferLockBaseAddress(source, .readOnly) == kCVReturnSuccess else { throw Trouble.unreadable }
        defer { CVPixelBufferUnlockBaseAddress(source, .readOnly) }
        guard let yBase = CVPixelBufferGetBaseAddressOfPlane(source, 0),
              let cBase = CVPixelBufferGetBaseAddressOfPlane(source, 1) else { throw Trouble.unreadable }
        let yWidth = CVPixelBufferGetWidthOfPlane(source, 0), yHeight = CVPixelBufferGetHeightOfPlane(source, 0)
        let cWidth = CVPixelBufferGetWidthOfPlane(source, 1), cHeight = CVPixelBufferGetHeightOfPlane(source, 1)
        let (width, height) = Self.size(width: yWidth, height: yHeight, longSide: longSide)

        let luma = vImage_Buffer(data: yBase, height: vImagePixelCount(yHeight), width: vImagePixelCount(yWidth),
                                 rowBytes: CVPixelBufferGetBytesPerRowOfPlane(source, 0))
        let cb = plane("cb", cWidth, cHeight).buffer, cr = plane("cr", cWidth, cHeight).buffer
        try split(cBase, rowBytes: CVPixelBufferGetBytesPerRowOfPlane(source, 1), cb, cr)

        let y = try scaled(luma, "y", width, height)
        return try mix(y, scaled(cb, "cb scaled", width, height), scaled(cr, "cr scaled", width, height), rule, width, height)
    }

    private func plane(_ name: String, _ width: Int, _ height: Int) -> Plane {
        if let old = planes[name], old.width == width, old.height == height { return old }
        let new = Plane(width: width, height: height)
        planes[name] = new
        return new
    }

    private func check(_ error: vImage_Error) throws {
        if error != kvImageNoError { throw Trouble.vImage(error) }
    }

    private func split(_ chroma: UnsafeMutableRawPointer, rowBytes: Int, _ cb: vImage_Buffer, _ cr: vImage_Buffer) throws {
        var cb = cb, cr = cr
        try withUnsafePointer(to: &cb) { cb in
            try withUnsafePointer(to: &cr) { cr in
                var from: [UnsafeRawPointer?] = [UnsafeRawPointer(chroma), UnsafeRawPointer(chroma + 1)]
                var to: [UnsafePointer<vImage_Buffer>?] = [cb, cr]
                try check(vImageConvert_ChunkyToPlanar8(&from, &to, 2, 2, cb.pointee.width, cb.pointee.height, rowBytes,
                                                        vImage_Flags(kvImageNoFlags)))
            }
        }
    }

    private func scaled(_ source: vImage_Buffer, _ name: String, _ width: Int, _ height: Int) throws -> vImage_Buffer {
        if Int(source.width) == width, Int(source.height) == height { return source }
        var from = source, to = plane(name, width, height).buffer
        let need = vImageScale_Planar8(&from, &to, nil, vImage_Flags(kvImageGetTempBufferSize))
        guard need >= 0 else { throw Trouble.vImage(need) }
        if need > scratchSize {
            scratch?.deallocate()
            scratch = .allocate(byteCount: need, alignment: 64)
            scratchSize = need
        }
        try check(vImageScale_Planar8(&from, &to, scratch, vImage_Flags(kvImageNoFlags)))
        return to
    }

    private func mix(_ y: vImage_Buffer, _ cb: vImage_Buffer, _ cr: vImage_Buffer, _ rule: YCbCrRule,
                     _ width: Int, _ height: Int) throws -> PixelImage {
        let unit = 4096.0
        func whole(_ v: Double) -> Int16 { Int16((v * unit).rounded()) }
        // one row per source plane, one column per colour
        let matrix: [Int16] = [whole(rule.luma), whole(rule.luma), whole(rule.luma),
                               0, whole(rule.greenFromCb), whole(rule.blueFromCb),
                               whole(rule.redFromCr), whole(rule.greenFromCr), 0]
        let before: [Int16] = [Int16(-rule.blackLevel), -128, -128]
        let after = [Int32](repeating: Int32(unit / 2), count: 3)
        var sources = [y, cb, cr]
        var colors = ["r", "g", "b"].map { plane($0, width, height).buffer }
        try sources.withUnsafeMutableBufferPointer { s in
            try colors.withUnsafeMutableBufferPointer { d in
                var from: [UnsafePointer<vImage_Buffer>?] = (0..<3).map { UnsafePointer(s.baseAddress! + $0) }
                var to: [UnsafePointer<vImage_Buffer>?] = (0..<3).map { UnsafePointer(d.baseAddress! + $0) }
                try check(vImageMatrixMultiply_Planar8(&from, &to, 3, 3, matrix, Int32(unit), before, after,
                                                       vImage_Flags(kvImageNoFlags)))
            }
        }
        var error = kvImageNoError
        let pixels = [UInt8](unsafeUninitializedCapacity: width * height * 4) { memory, count in
            var target = vImage_Buffer(data: memory.baseAddress!, height: vImagePixelCount(height),
                                       width: vImagePixelCount(width), rowBytes: width * 4)
            // The function is named after BGRX; red and blue swapped on purpose, that gives RGBX
            error = vImageConvert_Planar8ToBGRX8888(&colors[0], &colors[1], &colors[2], 255, &target, vImage_Flags(kvImageNoFlags))
            count = error == kvImageNoError ? width * height * 4 : 0
        }
        try check(error)
        return PixelImage(width: width, height: height, pixels: pixels)
    }
}
