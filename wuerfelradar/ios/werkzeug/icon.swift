// Draws the app icon, a die on a radar screen: swift werkzeug/icon.swift App/Assets.xcassets/AppIcon.appiconset/icon.png
import CoreGraphics
import Foundation
import ImageIO
import UniformTypeIdentifiers

guard CommandLine.arguments.count == 2 else { print("swift icon.swift <file.png>"); exit(2) }
let side = 1024.0
let space = CGColorSpace(name: CGColorSpace.sRGB)!
func color(_ hex: Int, _ alpha: Double = 1) -> CGColor {
    CGColor(colorSpace: space, components: [16, 8, 0].map { CGFloat((hex >> $0) & 255) / 255 } + [alpha])!
}
// No alpha channel: the App Store refuses icons with one
let pen = CGContext(data: nil, width: Int(side), height: Int(side), bitsPerComponent: 8, bytesPerRow: 0, space: space,
                    bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
pen.translateBy(x: 0, y: side)
pen.scaleBy(x: 1, y: -1)

// The room, lit from the screen
let centre = CGPoint(x: 512, y: 560)
let room = CGGradient(colorsSpace: space, colors: [color(0x1b4a50), color(0x0d252b), color(0x070e11)] as CFArray, locations: [0, 0.55, 1])!
pen.drawRadialGradient(room, startCenter: centre, startRadius: 0, endCenter: centre, endRadius: 760, options: .drawsAfterEndLocation)

// The sweep with its afterglow
// pixel by pixel: the conic gradient of CoreGraphics leaves a moire pattern
let pixels = pen.data!.assumingMemoryBound(to: UInt8.self)
for y in 0..<Int(side) {
    for x in 0..<Int(side) {
        // 0 at the beam, growing against the clock
        let behind = (-0.62 - atan2(Double(y) + 0.5 - centre.y, Double(x) + 0.5 - centre.x) + 4 * .pi).truncatingRemainder(dividingBy: 2 * .pi)
        let alpha = 0.5 * pow(max(0, 1 - behind / 2.1), 2), i = y * pen.bytesPerRow + 4 * x
        for (j, light) in [0x8f, 0xe3, 0xd0].enumerated() {
            pixels[i + j] = UInt8((Double(pixels[i + j]) * (1 - alpha) + Double(light) * alpha).rounded())
        }
    }
}
for (r, alpha) in [(300.0, 0.55), (440, 0.34), (590, 0.2)] {
    pen.setStrokeColor(color(0x8fe3d0, alpha))
    pen.setLineWidth(9)
    pen.strokeEllipse(in: CGRect(x: centre.x - r, y: centre.y - r, width: 2 * r, height: 2 * r))
}

// The die: three faces of a cube seen from above, with rounded corners
let edge = 236.0, across = edge * cos(Double.pi / 6), down = edge * 0.5
let top = CGPoint(x: centre.x, y: centre.y - edge - 14)
func corner(_ u: Double, _ v: Double, _ w: Double) -> CGPoint { // u to the right, v to the left, w down
    CGPoint(x: top.x + (u - v) * across, y: top.y + (u + v) * down + w * edge)
}
func rounded(_ p: [CGPoint], _ r: Double) -> CGPath {
    let path = CGMutablePath()
    path.move(to: CGPoint(x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2))
    for i in 1...p.count { path.addArc(tangent1End: p[i % p.count], tangent2End: p[(i + 1) % p.count], radius: r) }
    path.closeSubpath()
    return path
}
pen.saveGState()
pen.setShadow(offset: CGSize(width: 0, height: -36), blur: 90, color: color(0x000000, 0.75))
pen.addPath(rounded([corner(0, 0, 0), corner(1, 0, 0), corner(1, 0, 1), corner(1, 1, 1), corner(0, 1, 1), corner(0, 1, 0)], 46))
pen.setFillColor(color(0x8f1712))
pen.fillPath()
pen.restoreGState()

let faces: [(Int, (Double, Double) -> CGPoint, [(Double, Double)])] = [
    (0xf4553f, { corner($0, $1, 0) }, [(0.5, 0.5)]),
    (0xb3221b, { corner($0, 1, $1) }, [(0.26, 0.26), (0.74, 0.74)]),
    (0xd93327, { corner(1, 1 - $0, $1) }, [(0.25, 0.25), (0.5, 0.5), (0.75, 0.75)]),
]
for (paint, at, pips) in faces {
    pen.addPath(rounded([at(0, 0), at(1, 0), at(1, 1), at(0, 1)], 30))
    pen.setFillColor(color(paint))
    pen.fillPath()
    pen.setFillColor(color(0xf5f2e9))
    for (u, v) in pips {
        let ring = CGMutablePath()
        for i in 0..<48 {
            let a = Double(i) * .pi / 24, p = at(u + 0.105 * cos(a), v + 0.105 * sin(a))
            if i == 0 { ring.move(to: p) } else { ring.addLine(to: p) }
        }
        ring.closeSubpath()
        pen.addPath(ring)
        pen.fillPath()
    }
}

let url = URL(fileURLWithPath: CommandLine.arguments[1])
let out = CGImageDestinationCreateWithURL(url as CFURL, UTType.png.identifier as CFString, 1, nil)!
CGImageDestinationAddImage(out, pen.makeImage()!, nil)
exit(CGImageDestinationFinalize(out) ? 0 : 1)
