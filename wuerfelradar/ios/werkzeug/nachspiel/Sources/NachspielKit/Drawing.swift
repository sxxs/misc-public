import CoreGraphics
import CoreText
import Foundation
import RadarLog
import RadarTypes
import RadarVision

/// The picture with everything the app believed about it:
/// grid every 5 cm, outline of the field with its front edge thick, a ring round every mark; every piece with its box and a cross on its foot;
/// thin white boxes for what the app itself saw; magenta for things that are no pieces;
/// the pattern as dashed circles with the radius of the tolerance.
public func annotate(_ image: PixelImage, _ moment: Moment, seen: Sight, settings: Settings) -> CGImage? {
    guard let picture = PictureFile.cgImage(image), let space = CGColorSpace(name: CGColorSpace.sRGB),
          let g = CGContext(data: nil, width: image.width, height: image.height, bitsPerComponent: 8, bytesPerRow: 0, space: space,
                            bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue) else { return nil }
    g.draw(picture, in: CGRect(x: 0, y: 0, width: image.width, height: image.height))
    // Pixel (0, 0) is the centre of the upper left one, CoreGraphics counts from the lower left corner
    func at(_ p: Vec2) -> CGPoint { CGPoint(x: p.x + 0.5, y: Double(image.height) - p.y - 0.5) }
    let white = CGColor(gray: 1, alpha: 0.9), black = CGColor(gray: 0, alpha: 0.7), magenta = CGColor(red: 1, green: 0, blue: 1, alpha: 1)

    /// With a dark edge, so that it can be seen on paper and wood
    func line(_ points: [Vec2?], _ color: CGColor, _ width: Double, dash: [CGFloat] = [], closed: Bool = false) {
        let points = points.compactMap { $0 }.map(at)
        guard points.count > 1, points.allSatisfy({ abs($0.x) < 1e5 && abs($0.y) < 1e5 }) else { return }
        for (c, w) in [(black, width + 1.5), (color, width)] {
            g.setStrokeColor(c); g.setLineWidth(w); g.setLineDash(phase: 0, lengths: dash)
            g.addLines(between: points)
            if closed { g.closePath() }
            g.strokePath()
        }
    }
    func box(_ b: [Double], _ color: CGColor, _ width: Double, _ grow: Double) {
        guard b.count == 4 else { return }
        let (l, t, r, u) = (b[0] - grow, b[1] - grow, b[2] + grow, b[3] + grow)
        line([Vec2(l, t), Vec2(r, t), Vec2(r, u), Vec2(l, u)], color, width, closed: true)
    }
    func write(_ text: String, _ p: Vec2, _ color: CGColor, _ size: Double = 13) {
        let font = CTFontCreateWithName("Menlo-Bold" as CFString, size, nil)
        let words = NSAttributedString(string: text, attributes: [.init(kCTFontAttributeName as String): font, .init(kCTForegroundColorAttributeName as String): color])
        let run = CTLineCreateWithAttributedString(words), wide = CTLineGetTypographicBounds(run, nil, nil, nil)
        let q = at(Vec2(min(max(p.x, 3), Double(image.width) - wide - 3), min(max(p.y, size + 2), Double(image.height) - 6)))
        g.setFillColor(CGColor(gray: 0, alpha: 0.65))
        g.fill(CGRect(x: q.x - 2, y: q.y - 3, width: wide + 4, height: size + 4))
        g.textPosition = q
        CTLineDraw(run, g)
    }

    write("Moment \(moment.number): \(moment.reason)", Vec2(8, 20), white)
    guard let sheet = moment.sheet else { return g.makeImage() }
    let view = SheetView(sheet: sheet, camera: moment.camera), W = sheet.size.width, D = sheet.size.depth
    let faint = CGColor(red: 0.3, green: 0.9, blue: 1, alpha: 0.7)
    for x in stride(from: 5.0, to: W, by: 5) { line([view.toImage(x, 0), view.toImage(x, D)], faint, 0.7) }
    for y in stride(from: 5.0, to: D, by: 5) { line([view.toImage(0, y), view.toImage(W, y)], faint, 0.7) }
    let outline = moment.field?.outline ?? [Vec2(0, 0), Vec2(W, 0), Vec2(W, D), Vec2(0, D)]
    line(outline.map { view.toImage($0.x, $0.y) }, faint, 1.5, closed: true)
    line(outline.prefix(2).map { view.toImage($0.x, $0.y) }, faint, 4)
    if let p = view.toImage((outline[0].x + outline[1].x) / 2, (outline[0].y + outline[1].y) / 2) { write("vorn", p, faint, 11) }
    for m in moment.field?.marks ?? [] {
        line((0..<32).map { i in
            let a = Double(i) / 32 * 2 * .pi
            return view.toImage(m.at.x + settings.markRadius * cos(a), m.at.y + settings.markRadius * sin(a))
        }, paint(m.color), 1.5, closed: true)
    }

    for p in moment.pattern ?? [] {
        let ring = (0..<48).map { i -> Vec2? in
            let a = Double(i) / 48 * 2 * .pi
            return view.toImage(p.x + settings.tolerance * cos(a), p.y + settings.tolerance * sin(a))
        }
        line(ring, paint(p.color), 1.5, dash: [6, 4], closed: true)
    }
    for p in moment.sight?.pieces ?? [] { box(p.box, white, 1, 4) }
    for p in seen.pieces {
        let color = paint(p.color)
        box(p.box, color, 2, 1)
        let arm = 0.6
        line([view.toImage(p.x - arm, p.y), view.toImage(p.x + arm, p.y)], color, 2)
        line([view.toImage(p.x, p.y - arm), view.toImage(p.x, p.y + arm)], color, 2)
        write("\(word(p.color)) \(place(p))\(p.covered ? " verdeckt" : "")", Vec2(p.box[2] + 6, p.box[1] + 6), white, 11)
    }
    for p in seen.odd {
        box(p.box, magenta, 2, 1)
        write("kein Teil \(number(p.width)) × \(number(p.height))", Vec2(p.box[0], p.box[1] - 5), magenta, 11)
    }
    if seen.raised { write("LiDAR: Hand", Vec2(8, 40), magenta) }
    return g.makeImage()
}

private func paint(_ color: PieceColor?) -> CGColor {
    switch color {
    case .rot: CGColor(red: 1, green: 0.25, blue: 0.2, alpha: 1)
    case .gelb: CGColor(red: 1, green: 0.85, blue: 0.1, alpha: 1)
    case .gruen: CGColor(red: 0.2, green: 0.9, blue: 0.35, alpha: 1)
    case .blau: CGColor(red: 0.35, green: 0.6, blue: 1, alpha: 1)
    case nil: CGColor(gray: 0.9, alpha: 1)
    }
}
