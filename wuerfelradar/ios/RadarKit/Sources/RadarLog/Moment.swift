import Foundation
import RadarTypes
import RadarVision

/// How the camera was set when a picture was taken
public struct CameraLook: Codable, Equatable, Sendable {
    /// s
    public var exposure: Double
    public var iso: Double
    /// Gains of the white balance for red, green and blue
    public var balance: [Double]
    public var exposureHeld, balanceHeld: Bool
    public init(exposure: Double, iso: Double, balance: [Double], exposureHeld: Bool, balanceHeld: Bool) {
        self.exposure = exposure; self.iso = iso; self.balance = balance
        self.exposureHeld = exposureHeld; self.balanceHeld = balanceHeld
    }
}

/// Raw little endian numbers, row by row
public struct DepthFile: Codable, Equatable, Sendable {
    public var width, height: Int
    /// Float32, m
    public var metres: String
    /// UInt8, 0 to 2; nil if the sensor did not say
    public var confidence: String?
    public init(width: Int, height: Int, metres: String, confidence: String?) {
        self.width = width; self.height = height; self.metres = metres; self.confidence = confidence
    }
}

/// Everything needed to compute one picture again
public struct Moment: Equatable, Sendable {
    /// 2: with the field, the look of the table and its plane. Files of format 1 have only a sheet of A4.
    public static let currentFormat = 2
    public var format = Moment.currentFormat
    public var number: Int
    public var reason: String
    /// s since the session began, when the picture was taken
    public var t: Double
    public var camera: CameraPose
    public var sheet: Sheet?
    /// nil in files of format 1; its frame is `sheet`
    public var field: Field?
    /// What the app knew of the empty table when it looked at this picture
    public var ground: TableLook?
    /// The top of the table as measured by then. Only for looking into it later: the field contains it.
    public var plane: TablePlane?
    public var settings: Settings
    /// The colours the app knew when it looked at this picture. nil: before learning.
    public var learned: [LearnedColor]?
    public var pattern: [Piece]?
    /// What the app saw; nil if it did not look at this picture
    public var sight: Sight?
    public var tracking: String
    public var look: CameraLook?
    /// Names of the files beside this one; nil if no pictures were kept
    public var picture: String?
    public var depth: DepthFile?

    public init(number: Int, reason: String, t: Double, camera: CameraPose, sheet: Sheet?, settings: Settings, learned: [LearnedColor]?,
                pattern: [Piece]?, sight: Sight?, tracking: String, look: CameraLook? = nil, picture: String? = nil, depth: DepthFile? = nil,
                field: Field? = nil, ground: TableLook? = nil, plane: TablePlane? = nil) {
        self.number = number; self.reason = reason; self.t = t; self.camera = camera; self.sheet = sheet; self.settings = settings
        self.learned = learned; self.pattern = pattern; self.sight = sight; self.tracking = tracking; self.look = look
        self.picture = picture; self.depth = depth
        self.field = field; self.ground = ground; self.plane = plane
    }
}

extension Moment: Codable {
    private enum CodingKeys: String, CodingKey {
        case format, number, reason, t, camera, sheet, settings, learned, pattern, sight, tracking, look, picture, depth, field, ground, plane
    }

    /// By hand because of the settings: a later version has more of them
    public init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        guard let settings = Settings(values: try c.decode([String: Double].self, forKey: .settings)) else {
            throw DecodingError.dataCorruptedError(forKey: .settings, in: c, debugDescription: "settings do not fit")
        }
        self.init(number: try c.decode(Int.self, forKey: .number), reason: try c.decode(String.self, forKey: .reason),
                  t: try c.decode(Double.self, forKey: .t), camera: try c.decode(CameraPose.self, forKey: .camera),
                  sheet: try c.decodeIfPresent(Sheet.self, forKey: .sheet), settings: settings,
                  learned: try c.decodeIfPresent([LearnedColor].self, forKey: .learned),
                  pattern: try c.decodeIfPresent([Piece].self, forKey: .pattern), sight: try c.decodeIfPresent(Sight.self, forKey: .sight),
                  tracking: try c.decode(String.self, forKey: .tracking), look: try c.decodeIfPresent(CameraLook.self, forKey: .look),
                  picture: try c.decodeIfPresent(String.self, forKey: .picture), depth: try c.decodeIfPresent(DepthFile.self, forKey: .depth),
                  field: try c.decodeIfPresent(Field.self, forKey: .field), ground: try c.decodeIfPresent(TableLook.self, forKey: .ground),
                  plane: try c.decodeIfPresent(TablePlane.self, forKey: .plane))
        format = try c.decode(Int.self, forKey: .format)
    }
}

extension Sheet: Codable {
    private enum CodingKeys: String, CodingKey { case size, origin, right, back, up }

    public init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        self.init(size: try c.decode(SheetSize.self, forKey: .size), origin: try c.decode(Vec3.self, forKey: .origin),
                  right: try c.decode(Vec3.self, forKey: .right), back: try c.decode(Vec3.self, forKey: .back), up: try c.decode(Vec3.self, forKey: .up))
    }

    public func encode(to encoder: Encoder) throws {
        var c = encoder.container(keyedBy: CodingKeys.self)
        try c.encode(size, forKey: .size)
        try c.encode(origin, forKey: .origin)
        try c.encode(right, forKey: .right)
        try c.encode(back, forKey: .back)
        try c.encode(up, forKey: .up)
    }
}

/// The eyes of the app for a recorded picture. nil without a sheet, or with a picture of another size.
public func eyes(_ moment: Moment, image: PixelImage, depth: DepthMap?) -> FrameEyes? {
    guard let sheet = moment.sheet, image.width == moment.camera.width, image.height == moment.camera.height,
          image.pixels.count == image.width * image.height * 4 else { return nil }
    return FrameEyes(image: image, depth: depth, view: SheetView(sheet: sheet, camera: moment.camera), field: moment.field, look: moment.ground)
}

/// Looks at a recorded picture again, exactly as the app does. Other `settings` show what they would have changed.
public func replay(_ moment: Moment, image: PixelImage, depth: DepthMap?, settings: Settings? = nil) -> Sight {
    eyes(moment, image: image, depth: depth)?.look(colors: moment.learned, settings: settings ?? moment.settings) ?? Sight()
}
