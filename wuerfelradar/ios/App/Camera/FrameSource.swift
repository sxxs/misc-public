import RadarLog
import RadarTypes
import UIKit

enum Tracking: Equatable, Sendable {
    case normal
    /// German sentence for the player: what is wrong and what helps
    case limited(String)
    case unavailable(String)
}

/// One picture of the camera, copied: nothing in here belongs to ARKit any more
struct CameraFrame: Sendable {
    /// s, monotonic
    var time: Double
    /// Working image, long side 960 px, always as the sensor delivers it (landscape)
    var image: PixelImage
    var depth: DepthMap?
    /// Already scaled to the working image
    var camera: CameraPose
    /// The top of the table as measured so far; nil while it is not known
    var plane: TablePlane?
    var tracking: Tracking
    /// The same in the words of ARKit, for the log
    var trackingReason = "normal"
    /// nil if the camera does not say
    var look: CameraLook?
    /// Pictures left out since the last one because the receiver was still busy
    var dropped = 0
}

/// The camera as the rest of the app sees it: ARKit on the phone, a ray tracer in the demo
@MainActor
protocol FrameSource: AnyObject {
    /// Called on a background queue. The receiver may be slow: the source then drops pictures and never queues them.
    var onFrame: (@Sendable (CameraFrame) -> Void)? { get set }
    /// German sentence while something is wrong with the camera as a whole, nil when it is over
    var onTrouble: ((String?) -> Void)? { get set }
    /// World coordinates have started anew: a stored sheet is void. AppModel has to set this, call
    /// Game.forgetSheet, drop its Sheet and show the corner step with a sentence that says why.
    var onWorldLost: (() -> Void)? { get set }
    /// The whole sensor image, never cropped, fitted into the view and turned by `quarterTurns`
    func makePreview() -> UIView
    /// Clockwise quarter turns that bring the sensor image upright for the present interface orientation
    var quarterTurns: Int { get }
    func start()
    func pause()
    /// Nobody looks at the pictures for a while. The camera goes on, because the place in the room must not get lost, but
    /// nothing is copied or drawn.
    func idle(_ on: Bool)
    /// Four corners of an empty sheet of paper in working image px, any order; nil if none was found.
    /// Marks on the bare table are looked for in the pictures of `onFrame`.
    func suggestCorners() async -> [Vec2]?
    /// Holds exposure and white balance, or gives them back to the camera
    func holdLook(_ hold: Bool)
    /// Full resolution JPEG without any metadata
    func photo() async -> Data?
    /// Lines for the diagnosis: lens, format, LiDAR, what can be held
    var facts: [String] { get }
}
