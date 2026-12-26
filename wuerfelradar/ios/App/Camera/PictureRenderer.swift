import CoreVideo
import Metal
import QuartzCore
import RadarTypes
import RadarVision
import simd

/// Draws a camera picture with Metal. The place of its corners comes from PictureMapping, so that everything drawn
/// over the picture fits it by construction. Without UIKit, so that it can be tested on a Mac. One queue at a time.
final class PictureRenderer {
    private struct Corner { var place, picture: SIMD2<Float> }
    private struct Colors { var matrix: simd_float3x3; var offset: SIMD3<Float> }

    let device: MTLDevice
    private let queue: MTLCommandQueue
    private let pipeline: MTLRenderPipelineState
    private let cache: CVMetalTextureCache

    // Compiled on the device: a .metal file would need the Metal toolchain, which Xcode only loads on demand
    private static let shaders = """
    #include <metal_stdlib>
    using namespace metal;
    struct Corner { float2 place; float2 picture; };
    struct Point { float4 position [[position]]; float2 picture; };
    struct Colors { float3x3 matrix; float3 offset; };
    vertex Point corner(uint i [[vertex_id]], constant Corner *corners [[buffer(0)]]) {
        return { float4(corners[i].place, 0, 1), corners[i].picture };
    }
    fragment float4 color(Point in [[stage_in]], texture2d<float> luma [[texture(0)]], texture2d<float> chroma [[texture(1)]],
                          constant Colors &rule [[buffer(0)]]) {
        constexpr sampler smooth(filter::linear, address::clamp_to_edge);
        float3 ycc = float3(luma.sample(smooth, in.picture).r, chroma.sample(smooth, in.picture).rg);
        return float4(saturate(rule.matrix * (ycc - rule.offset)), 1);
    }
    """

    init?(device: MTLDevice? = MTLCreateSystemDefaultDevice()) {
        guard let device, let queue = device.makeCommandQueue(),
              let library = try? device.makeLibrary(source: Self.shaders, options: nil) else { return nil }
        let plan = MTLRenderPipelineDescriptor()
        plan.vertexFunction = library.makeFunction(name: "corner")
        plan.fragmentFunction = library.makeFunction(name: "color")
        plan.colorAttachments[0].pixelFormat = .bgra8Unorm
        var cache: CVMetalTextureCache?
        guard let pipeline = try? device.makeRenderPipelineState(descriptor: plan),
              CVMetalTextureCacheCreate(nil, nil, device, nil, &cache) == kCVReturnSuccess, let cache else { return nil }
        self.device = device; self.queue = queue; self.pipeline = pipeline; self.cache = cache
    }

    /// Returns false when nothing was sent to the graphics unit; `done` is called only after true.
    /// `drawable` is asked for last, because it is scarce and may have to be waited for.
    func draw(_ source: CVPixelBuffer, quarterTurns: Int, viewWidth: Double, viewHeight: Double,
              target: () -> (texture: MTLTexture, drawable: MTLDrawable?)?, done: @escaping @Sendable () -> Void) -> Bool {
        guard viewWidth > 0, viewHeight > 0, let rule = YCbCrRule(source),
              let luma = texture(source, 0, .r8Unorm), let chroma = texture(source, 1, .rg8Unorm),
              let lumaTexture = CVMetalTextureGetTexture(luma), let chromaTexture = CVMetalTextureGetTexture(chroma) else { return false }
        var corners = Self.corners(imageWidth: CVPixelBufferGetWidth(source), imageHeight: CVPixelBufferGetHeight(source),
                                   viewWidth: viewWidth, viewHeight: viewHeight, quarterTurns: quarterTurns)
            .map { Corner(place: $0.place, picture: $0.picture) }
        let l = Float(rule.luma)
        var colors = Colors(matrix: simd_float3x3(columns: (SIMD3(l, l, l),
                                                            SIMD3(0, Float(rule.greenFromCb), Float(rule.blueFromCb)),
                                                            SIMD3(Float(rule.redFromCr), Float(rule.greenFromCr), 0))),
                            offset: SIMD3(Float(rule.blackLevel) / 255, 128 / 255, 128 / 255))
        guard let commands = queue.makeCommandBuffer(), let target = target() else { return false }
        let pass = MTLRenderPassDescriptor()
        pass.colorAttachments[0].texture = target.texture
        pass.colorAttachments[0].loadAction = .clear
        pass.colorAttachments[0].storeAction = .store
        pass.colorAttachments[0].clearColor = MTLClearColor(red: 0, green: 0, blue: 0, alpha: 1)
        guard let encoder = commands.makeRenderCommandEncoder(descriptor: pass) else { return false }
        encoder.setRenderPipelineState(pipeline)
        encoder.setVertexBytes(&corners, length: MemoryLayout<Corner>.stride * corners.count, index: 0)
        encoder.setFragmentBytes(&colors, length: MemoryLayout<Colors>.stride, index: 0)
        encoder.setFragmentTexture(lumaTexture, index: 0)
        encoder.setFragmentTexture(chromaTexture, index: 1)
        encoder.drawPrimitives(type: .triangleStrip, vertexStart: 0, vertexCount: 4)
        encoder.endEncoding()
        if let drawable = target.drawable { commands.present(drawable) }
        // The textures, and with them the buffer of the camera, live exactly until the picture is drawn
        let held = Held(textures: [luma, chroma])
        commands.addCompletedHandler { _ in withExtendedLifetime(held) {}; done() }
        commands.commit()
        CVMetalTextureCacheFlush(cache, 0)
        return true
    }

    private struct Held: @unchecked Sendable { let textures: [CVMetalTexture] }

    /// Outer corners of the picture as a triangle strip: in clip space (-1 to 1, y up) and in the texture (0 to 1, y down)
    static func corners(imageWidth: Int, imageHeight: Int, viewWidth: Double, viewHeight: Double,
                        quarterTurns: Int) -> [(place: SIMD2<Float>, picture: SIMD2<Float>)] {
        let w = Double(imageWidth), h = Double(imageHeight)
        let mapping = PictureMapping(imageWidth: w, imageHeight: h, viewWidth: viewWidth, viewHeight: viewHeight, quarterTurns: quarterTurns)
        return [(0.0, 0.0), (1, 0), (0, 1), (1, 1)].map { u, v in
            let p = mapping.toView(Vec2(u * w - 0.5, v * h - 0.5))
            return (SIMD2(Float(2 * p.x / viewWidth - 1), Float(1 - 2 * p.y / viewHeight)), SIMD2(Float(u), Float(v)))
        }
    }

    private func texture(_ source: CVPixelBuffer, _ plane: Int, _ format: MTLPixelFormat) -> CVMetalTexture? {
        var texture: CVMetalTexture?
        CVMetalTextureCacheCreateTextureFromImage(nil, cache, source, nil, format, CVPixelBufferGetWidthOfPlane(source, plane),
                                                  CVPixelBufferGetHeightOfPlane(source, plane), plane, &texture)
        return texture
    }
}
