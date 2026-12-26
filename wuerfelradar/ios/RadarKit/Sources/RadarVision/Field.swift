// The field: four marks on the bare table, or a sheet of paper of any size. The plane of the table is known, so the four
// corners in the picture give its true size.

import Foundation
import RadarTypes

/// A pawn or a die that marks a corner of the field
public struct Mark: Codable, Equatable, Sendable {
    /// Middle of its foot, sheet cm
    public var at: Vec2
    public var color: PieceColor?
    public var hue, saturation: Double
    /// cm, if it was measured
    public var height: Double?
    public init(at: Vec2, color: PieceColor? = nil, hue: Double = 0, saturation: Double = 0, height: Double? = nil) {
        self.at = at; self.color = color; self.hue = hue; self.saturation = saturation; self.height = height
    }
}

public struct Field: Equatable, Sendable {
    public var kind: FieldKind
    /// Coordinate frame: the smallest rectangle along the front edge that holds the outline
    public var sheet: Sheet
    /// cm: front left, front right, back right, back left. Any convex shape.
    public var outline: [Vec2]
    /// In the order of the outline; empty for paper
    public var marks: [Mark]
    public init(kind: FieldKind, sheet: Sheet, outline: [Vec2], marks: [Mark] = []) {
        self.kind = kind; self.sheet = sheet; self.outline = outline; self.marks = marks
    }

    /// The colours of the marks, if there is one of each: then nobody has to teach them
    public var learned: [LearnedColor]? {
        let all = PieceColor.allCases.compactMap { c in
            marks.filter { $0.color == c }.count == 1 ? marks.first { $0.color == c }.map { LearnedColor(color: c, hue: $0.hue, saturation: $0.saturation) } : nil
        }
        return all.count == PieceColor.allCases.count ? all : nil
    }

    /// The same field with another front edge: after one quarter the one on the right, after two the one at the back
    public func turned(_ quarters: Int) -> Field {
        let n = ((quarters % 4) + 4) % 4
        return (0..<n).reduce(self) { f, _ in
            // The frame turns by a right angle; its new origin is the old front right corner
            func turn(_ p: Vec2) -> Vec2 { Vec2(p.y, f.sheet.size.width - p.x) }
            var next = f
            next.sheet = f.sheet.turned(1)
            next.outline = (0..<4).map { turn(f.outline[($0 + 1) % 4]) }
            if f.marks.count == 4 {
                next.marks = (0..<4).map { var m = f.marks[($0 + 1) % 4]; m.at = turn(m.at); return m }
            }
            return next
        }
    }

    /// This field with the front edge where `other` has it, as Sheet.facing. Marks of different colours know their
    /// corners, also when ARKit has started anew; otherwise both fields have to lie in the same world. If it is the same
    /// field, it gets the coordinates of the other one too.
    public func facing(like other: Field) -> Field { turned(like: other).framed(like: other) }

    private func turned(like other: Field) -> Field {
        let all = (0..<4).map(turned)
        func same(_ f: Field) -> Int { zip(f.marks, other.marks).filter { $0.color != nil && $0.color == $1.color }.count }
        if let known = all.max(by: { same($0) < same($1) }), same(known) >= 3, all.filter({ same($0) == same(known) }).count == 1 { return known }
        let wanted = V(other.sheet.back)
        return all.max { dot(V($0.sheet.back), wanted) < dot(V($1.sheet.back), wanted) }!
    }

    /// The same kind of field with the same shape up to so many cm at every corner. A pattern stored on one is valid on
    /// the other. Sizes are measured, so they never agree exactly.
    public func fits(_ other: Field, within cm: Double = 1.5) -> Bool {
        guard kind == other.kind else { return false }
        // The frame of a crooked field depends on its front edge; what counts are the corners against each other
        let m = move(onto: other)
        return zip(outline, other.outline).allSatisfy { p, q in
            let at = m.place(p)
            return hypot(at.x - q.x, at.y - q.y) <= cm
        }
    }

    /// The best turn and shift that lays these corners on those of `other`
    private func move(onto other: Field) -> (cos: Double, sin: Double, place: (Vec2) -> Vec2) {
        let a = middle, b = other.middle
        var along = 0.0, across = 0.0
        for (p, q) in zip(outline, other.outline) {
            let (px, py, qx, qy) = (p.x - a.x, p.y - a.y, q.x - b.x, q.y - b.y)
            along += px * qx + py * qy; across += px * qy - py * qx
        }
        let l = max(1e-9, (along * along + across * across).squareRoot()), c = along / l, s = across / l
        return (c, s, { p in Vec2(b.x + c * (p.x - a.x) - s * (p.y - a.y), b.y + s * (p.x - a.x) + c * (p.y - a.y)) })
    }

    /// The same marks in the coordinates of `other`, if it has the same shape and front edge: a place in a pattern stays the
    /// same place in the room. The frame of a sheet of paper is always the same.
    public func framed(like other: Field) -> Field {
        guard kind == .table, fits(other) else { return self }
        let m = move(onto: other), right = V(sheet.right), back = V(sheet.back)
        // Its axes and its origin, seen from here
        let r = m.cos * right - m.sin * back, b = m.sin * right + m.cos * back, zero = m.place(Vec2(0, 0))
        var next = self
        next.sheet = Sheet(size: other.sheet.size, origin: Vec3(V(sheet.origin) - (zero.x * r + zero.y * b) / 100), right: Vec3(r), back: Vec3(b), up: sheet.up)
        next.outline = outline.map(m.place)
        next.marks = marks.map { var k = $0; k.at = m.place(k.at); return k }
        return next
    }

    /// How far its corners lie above or below the plane of the other field at most, cm. The same corners in the picture on
    /// another plane are a field of another size.
    public func lift(over other: Field) -> Double {
        let plane = TablePlane(point: other.sheet.origin, normal: other.sheet.up)
        return outline.map { p in 100 * abs(plane.height(Vec3(V(sheet.origin) + (p.x * V(sheet.right) + p.y * V(sheet.back)) / 100))) }.max() ?? 0
    }

    private var middle: Vec2 { Vec2(outline.reduce(0) { $0 + $1.x } / 4, outline.reduce(0) { $0 + $1.y } / 4) }
}

/// Sheet has no coding of its own here, so its parts are written one by one, by the names of its properties
extension Field: Codable {
    private enum CodingKeys: String, CodingKey { case kind, sheet, outline, marks }
    private struct Frame: Codable { var size: SheetSize, origin, right, back, up: Vec3 }

    public init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self), f = try c.decode(Frame.self, forKey: .sheet)
        self.init(kind: try c.decode(FieldKind.self, forKey: .kind),
                  sheet: Sheet(size: f.size, origin: f.origin, right: f.right, back: f.back, up: f.up),
                  outline: try c.decode([Vec2].self, forKey: .outline), marks: try c.decode([Mark].self, forKey: .marks))
        guard outline.count == 4 else { throw DecodingError.dataCorruptedError(forKey: .outline, in: c, debugDescription: "four corners") }
    }

    public func encode(to encoder: Encoder) throws {
        var c = encoder.container(keyedBy: CodingKeys.self)
        try c.encode(kind, forKey: .kind)
        try c.encode(Frame(size: sheet.size, origin: sheet.origin, right: sheet.right, back: sheet.back, up: sheet.up), forKey: .sheet)
        try c.encode(outline, forKey: .outline)
        try c.encode(marks, forKey: .marks)
    }
}

/// Four sided convex shape as half planes. Asked for every pixel, so all four are computed at once.
struct Outline {
    /// Inward normals and offsets: distance = x * nx + y * ny + off
    private let nx, ny, off: SIMD4<Double>

    init(_ p: [Vec2]) {
        precondition(p.count == 4)
        var nx = SIMD4<Double>.zero, ny = nx, off = nx
        for i in 0..<4 {
            let a = p[i], b = p[(i + 1) % 4], dx = b.x - a.x, dy = b.y - a.y, l = max(1e-9, (dx * dx + dy * dy).squareRoot())
            nx[i] = -dy / l; ny[i] = dx / l
            off[i] = -(a.x * nx[i] + a.y * ny[i])
        }
        self.nx = nx; self.ny = ny; self.off = off
    }

    @inline(__always) func inner(_ x: Double, _ y: Double) -> Double { (x * nx + y * ny + off).min() }
}

public extension SheetView {
    /// All of the field is in the picture, except perhaps a rim of so many cm
    func sees(_ field: Field, rim: Double) -> Bool {
        let c = Vec2(field.outline.reduce(0) { $0 + $1.x } / 4, field.outline.reduce(0) { $0 + $1.y } / 4)
        return field.outline.allSatisfy { p in
            let l = max(1e-9, ((c.x - p.x) * (c.x - p.x) + (c.y - p.y) * (c.y - p.y)).squareRoot()), k = 1.41 * rim / l
            guard let i = toImage(p.x + k * (c.x - p.x), p.y + k * (c.y - p.y)) else { return false }
            return i.x >= -0.5 && i.y >= -0.5 && i.x <= Double(camera.width) - 0.5 && i.y <= Double(camera.height) - 0.5
        }
    }
}

private enum Shape {
    /// Sides of a field, cm
    static let least = 8.0, most = 90.0
    /// Paper has right angles and opposite sides of the same length: degrees, share. Kitchen paper is soft and stretches.
    static let angle = 7.0, side = 0.1
}

/// Places the field. `corners` in px and in any order: the middles of the feet of the marks, or the corners of a sheet of
/// paper of any size. The size is measured on the plane of the table and never assumed. Front becomes the side that faces
/// the camera; if the lens is over the field, `quarterTurns` decides as in placeSheet.
public func placeField(corners: [Vec2], kind: FieldKind, camera: CameraPose, plane: TablePlane, quarterTurns: Int? = nil) -> Result<Field, SheetProblem> {
    guard corners.count == 4, ring(corners) != nil else { return .failure(.noQuad) }
    return placeField(marks: corners.map { MarkSeen(foot: $0) }, kind: kind, camera: camera, plane: plane, quarterTurns: quarterTurns)
}

/// The same for marks that were found, with their colours
public func placeField(marks: [MarkSeen], camera: CameraPose, plane: TablePlane, quarterTurns: Int? = nil) -> Result<Field, SheetProblem> {
    placeField(marks: marks, kind: .table, camera: camera, plane: plane, quarterTurns: quarterTurns)
}

/// A field that was set before and is looked for again: pieces of the running round may lie in it and take part in the
/// search. The first four marks that give the same field count, otherwise the four most likely ones.
public func placeField(among marks: [MarkSeen], like old: Field, camera: CameraPose, plane: TablePlane, quarterTurns: Int? = nil) -> Result<Field, SheetProblem> {
    let n = min(10, marks.count)
    func again(_ f: Field) -> Bool { (0..<4).contains { f.turned($0).fits(old) } }
    let first = placeField(marks: Array(marks.prefix(4)), camera: camera, plane: plane, quarterTurns: quarterTurns)
    if case .success(let f) = first, again(f) { return first }
    guard n > 4 else { return first }
    for a in 0..<(n - 3) { for b in (a + 1)..<(n - 2) { for c in (b + 1)..<(n - 1) { for d in (c + 1)..<n {
        let four = placeField(marks: [a, b, c, d].map { marks[$0] }, camera: camera, plane: plane, quarterTurns: quarterTurns)
        if case .success(let f) = four, again(f) { return four }
    } } } }
    return first
}

private func placeField(marks: [MarkSeen], kind: FieldKind, camera: CameraPose, plane: TablePlane, quarterTurns: Int?) -> Result<Field, SheetProblem> {
    let corners = marks.map(\.foot)
    guard let order = ring(corners) else { return .failure(.noQuad) }
    let lens = Lens(camera), up = unit(V(plane.normal))
    guard up.y >= cos(Limits.tilt * .pi / 180) else { return .failure(.notLevel) }
    let above = dot(lens.position - V(plane.point), up)
    var feet: [V] = []
    for i in order {
        let ray = lens.turnToWorld(lens.ray(corners[i])), down = -dot(ray, up)
        guard above > 0.02, down > 1e-3 else { return .failure(.tooFlat) }
        feet.append(lens.position + above / down * ray)
    }
    let middle = feet.reduce(V.zero, +) / 4, away = middle - (lens.position - above * up)
    guard atan2(above, length(away)) * 180 / .pi >= Limits.angle else { return .failure(.tooFlat) }

    let sides = (0..<4).map { feet[($0 + 1) % 4] - feet[$0] }, long = sides.map { 100 * length($0) }
    guard long.min()! >= Shape.least else { return .failure(.tooSmall) }
    guard long.max()! <= Shape.most else { return .failure(.wrongShape) }
    if kind == .paper {
        for i in 0..<4 {
            let turn = abs(dot(unit(sides[i]), unit(sides[(i + 1) % 4])))
            guard turn <= sin(Shape.angle * .pi / 180), abs(long[i] - long[(i + 2) % 4]) <= Shape.side * max(long[i], long[(i + 2) % 4]) else { return .failure(.wrongShape) }
        }
    }

    // Which side is the front one: how far the camera lies beyond it, 1 on its line
    let foot = lens.position - above * up
    let facing = (0..<4).map { i -> Double in
        let out = unit(cross(sides[i], up)), half = dot((feet[i] + feet[(i + 1) % 4]) / 2 - middle, out)
        return half > 1e-6 ? dot(foot - middle, out) / half : -.infinity
    }
    var front = facing.indices.max { facing[$0] < facing[$1] }!
    if facing[front] < 1, let quarterTurns {
        let t = ((quarterTurns % 4) + 4) % 4, view = lens.turnToWorld(V([0, -1, 0, 1][t], [-1, 0, 1, 0][t], 1))
        front = (0..<4).max { dot(cross(up, sides[$0]) / length(sides[$0]), view) < dot(cross(up, sides[$1]) / length(sides[$1]), view) }!
    }
    let at = (0..<4).map { feet[(front + $0) % 4] }, seen = (0..<4).map { marks[order[(front + $0) % 4]] }

    // The frame: along the mean of front and back side; for paper all four sides have a say
    var right = unit(at[1] - at[0]) + unit(at[2] - at[3])
    if kind == .paper { right += unit(cross(at[3] - at[0], up)) + unit(cross(at[2] - at[1], up)) }
    right = unit(right - dot(right, up) * up)
    let back = cross(up, right)
    let flat = at.map { Vec2(100 * dot($0 - middle, right), 100 * dot($0 - middle, back)) }
    var x0 = flat.map(\.x).min()!, x1 = flat.map(\.x).max()!, y0 = flat.map(\.y).min()!, y1 = flat.map(\.y).max()!
    if kind == .paper {
        x0 = (flat[0].x + flat[3].x) / 2; x1 = (flat[1].x + flat[2].x) / 2; y0 = (flat[0].y + flat[1].y) / 2; y1 = (flat[2].y + flat[3].y) / 2
    }
    let size = SheetSize(width: x1 - x0, depth: y1 - y0), origin = middle + x0 / 100 * right + y0 / 100 * back
    let sheet = Sheet(size: size, origin: Vec3(origin), right: Vec3(right), back: Vec3(back), up: Vec3(up))
    if kind == .paper {
        return .success(Field(kind: .paper, sheet: sheet, outline: [Vec2(0, 0), Vec2(size.width, 0), Vec2(size.width, size.depth), Vec2(0, size.depth)]))
    }
    let outline = flat.map { Vec2($0.x - x0, $0.y - y0) }
    return .success(Field(kind: .table, sheet: sheet, outline: outline,
                          marks: zip(outline, seen).map { Mark(at: $0, color: $1.color, hue: $1.hue, saturation: $1.saturation, height: $1.height > 0 ? $1.height : nil) }))
}
