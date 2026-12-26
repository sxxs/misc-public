import CoreVideo
import RadarTypes
import RadarVision
import simd

enum DepthCopy {
    /// nil if the format is unknown. Confidence is left out when it does not fit the depth.
    static func map(depth: CVPixelBuffer, confidence: CVPixelBuffer?) -> DepthMap? {
        let format = CVPixelBufferGetPixelFormatType(depth)
        guard format == kCVPixelFormatType_DepthFloat32 || format == kCVPixelFormatType_OneComponent32Float else { return nil }
        guard let metres = rows(of: depth, as: Float.self) else { return nil }
        let width = CVPixelBufferGetWidth(depth), height = CVPixelBufferGetHeight(depth)
        var levels: [UInt8] = []
        if let confidence, CVPixelBufferGetPixelFormatType(confidence) == kCVPixelFormatType_OneComponent8,
           CVPixelBufferGetWidth(confidence) == width, CVPixelBufferGetHeight(confidence) == height {
            levels = rows(of: confidence, as: UInt8.self) ?? []
        }
        return DepthMap(width: width, height: height, metres: metres, confidence: levels)
    }

    /// Rows in a pixel buffer may be longer than the picture is wide
    private static func rows<T: BitwiseCopyable>(of buffer: CVPixelBuffer, as type: T.Type) -> [T]? {
        guard CVPixelBufferLockBaseAddress(buffer, .readOnly) == kCVReturnSuccess else { return nil }
        defer { CVPixelBufferUnlockBaseAddress(buffer, .readOnly) }
        let width = CVPixelBufferGetWidth(buffer), height = CVPixelBufferGetHeight(buffer)
        let stride = CVPixelBufferGetBytesPerRow(buffer), row = width * MemoryLayout<T>.stride
        guard let base = CVPixelBufferGetBaseAddress(buffer), stride >= row else { return nil }
        return [T](unsafeUninitializedCapacity: width * height) { target, count in
            let to = UnsafeMutableRawPointer(target.baseAddress!)
            for y in 0..<height { (to + y * row).copyMemory(from: base + y * stride, byteCount: row) }
            count = width * height
        }
    }
}

enum PoseCopy {
    static func pose(intrinsics k: simd_float3x3, of full: (width: Double, height: Double),
                     to size: (width: Int, height: Int), transform t: simd_float4x4) -> CameraPose {
        let columns = [t.columns.0, t.columns.1, t.columns.2, t.columns.3]
        return CameraPose(width: Int(full.width), height: Int(full.height), fx: Double(k.columns.0.x), fy: Double(k.columns.1.y),
                          cx: Double(k.columns.2.x), cy: Double(k.columns.2.y),
                          transform: columns.flatMap { [Double($0.x), Double($0.y), Double($0.z), Double($0.w)] })
            .scaled(toWidth: size.width, height: size.height)
    }
}
