// Shared types. Pure Swift, no Apple framework: this package is built and tested on Linux too.
//
// Sheet coordinates: cm, x to the right, y away from the player, z up, origin at the front left corner.
// "Front" is the edge nearest to the camera when the sheet was set.
// Image coordinates: px of the working image, x right, y down, as the sensor delivers it. The phone may be
// held in any orientation, so nothing may assume that "down in the image" is "towards the player".

public struct Vec2: Equatable, Codable, Sendable {
    public var x, y: Double
    public init(_ x: Double, _ y: Double) { self.x = x; self.y = y }
}

public struct Vec3: Equatable, Codable, Sendable {
    public var x, y, z: Double
    public init(_ x: Double, _ y: Double, _ z: Double) { self.x = x; self.y = y; self.z = z }
}

public enum PieceColor: String, CaseIterable, Codable, Sendable {
    case rot, gelb, gruen, blau
}

/// Interleaved RGBA, 8 bit, gamma-coded sRGB as it comes from the camera
public struct PixelImage: Sendable {
    public var width, height: Int
    public var pixels: [UInt8]
    public init(width: Int, height: Int, pixels: [UInt8]) { self.width = width; self.height = height; self.pixels = pixels }
}

/// LiDAR depth in metres along the optical axis, row by row; 0 or NaN where unknown.
/// Covers the same field of view as the camera image, at a lower resolution.
public struct DepthMap: Sendable {
    public var width, height: Int
    public var metres: [Float]
    /// 0 low, 1 medium, 2 high; empty if unknown
    public var confidence: [UInt8]
    public init(width: Int, height: Int, metres: [Float], confidence: [UInt8] = []) {
        self.width = width; self.height = height; self.metres = metres; self.confidence = confidence
    }
}

public struct SheetSize: Equatable, Codable, Sendable {
    public var width, depth: Double
    public init(width: Double, depth: Double) { self.width = width; self.depth = depth }
    public static let landscape = SheetSize(width: 29.7, depth: 21)
    public static let portrait = SheetSize(width: 21, depth: 29.7)
}

/// One coloured thing on the sheet
public struct Piece: Equatable, Codable, Sendable {
    /// nil before the colours are learned
    public var color: PieceColor?
    /// foot point on the sheet, cm
    public var x, y: Double
    public var width, height: Double
    public var hue, saturation: Double
    /// foot hidden by something coloured in front of it
    public var covered: Bool
    /// height above the sheet according to LiDAR, cm; nil if not measured. Only for the log, never for judging.
    public var measuredHeight: Double?
    /// smallest upright box in the working image: min x, min y, max x, max y
    public var box: [Double]
    public init(color: PieceColor?, x: Double, y: Double, width: Double = 1.5, height: Double = 1.5,
                hue: Double = 0, saturation: Double = 0, covered: Bool = false, box: [Double] = [0, 0, 0, 0]) {
        self.color = color; self.x = x; self.y = y; self.width = width; self.height = height
        self.hue = hue; self.saturation = saturation; self.covered = covered; self.box = box
    }
}

public struct LearnedColor: Equatable, Codable, Sendable {
    public var color: PieceColor
    public var hue, saturation: Double
    public init(color: PieceColor, hue: Double, saturation: Double) { self.color = color; self.hue = hue; self.saturation = saturation }
}

/// What one frame shows
public struct Sight: Equatable, Codable, Sendable {
    public var pieces: [Piece]
    /// things that are no pieces: hand, table edge
    public var odd: [Piece]
    /// a hand or an arm according to LiDAR
    public var raised: Bool
    public init(pieces: [Piece] = [], odd: [Piece] = [], raised: Bool = false) { self.pieces = pieces; self.odd = odd; self.raised = raised }
    public var blocked: Bool { raised || !odd.isEmpty }
}

/// All values that may have to be tuned on the device
public struct Settings: Equatable, Codable, Sendable {
    // seeing
    public var margin = 0.5            // ignored rim of the sheet, cm
    public var satMin = 0.35           // saturation of a coloured pixel relative to the paper
    public var hueTolerance = 22.0     // degrees
    public var skinSat = 0.15          // warm tint above this counts as skin when the area is large (only without LiDAR)
    public var minArea = 0.35          // cm² as seen by the camera
    public var maxWidth = 4.0          // cm
    public var maxHeight = 5.5         // cm
    public var handHeight = 3.8        // LiDAR points higher than this above the sheet belong to a hand, cm
    public var handArea = 6.0          // so much of the sheet must lie below such points, cm²
    // rest
    public var motionDiff = 0.07       // brightness change that counts, share of the mean
    public var motionShare = 0.15      // so much of the sheet has to change, percent
    public var stillTime = 0.7         // s before measuring
    public var checkTime = 1.5         // s before the copy is checked
    public var unclearTime = 4.0       // s before the app says that the number is wrong
    public var frames = 5              // frames per measurement
    // judging and sound
    public var tolerance = 4.0         // cm
    public var far = 12.0              // cm, slowest beeping from here on
    public var pauseFar = 0.6, pauseNear = 0.07, beep = 0.05, piece = 1.2, hit = 0.8, buzz = 0.35, gap = 0.4 // s
    public init() {}
}

/// Where the camera is and how it projects. Pinhole camera without distortion.
public struct CameraPose: Equatable, Codable, Sendable {
    /// Size of the working image and focal length and principal point in its pixels.
    /// Pixel (0, 0) is the CENTRE of the upper left pixel, as in ARCamera.intrinsics.
    public var width, height: Int
    public var fx, fy, cx, cy: Double
    /// Camera to world, 16 values column by column as in ARCamera.transform. World in metres, y up (gravity).
    /// Camera axes: x right in the sensor image, y up in it, looking along -z.
    public var transform: [Double]
    public init(width: Int, height: Int, fx: Double, fy: Double, cx: Double, cy: Double, transform: [Double]) {
        self.width = width; self.height = height; self.fx = fx; self.fy = fy; self.cx = cx; self.cy = cy; self.transform = transform
    }
}

/// What the game needs from the camera. RadarVision implements it for real frames, the tests of the game fake it.
public protocol Eyes {
    /// Brightness of the sheet on a fixed grid in sheet coordinates, for comparing frames
    func sample() -> [Float]
    /// Finds the pieces. `colors` is nil before learning.
    func look(colors: [LearnedColor]?, settings: Settings) -> Sight
    /// How far the visible edge of the paper lies from where it should be, cm; nil if that cannot be told
    func drift() -> Double?
}

public extension Eyes {
    func drift() -> Double? { nil }
}
