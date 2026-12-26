import Accelerate
import QuartzCore
import RadarScene
import RadarTypes
import RadarVision
import UIKit

/// A camera that does not exist: a ray traced table, seen by a phone that leans on something. The field lies between four
/// pawns on the bare wood, or it is a sheet of kitchen paper.
@MainActor
final class DemoFrameSource: FrameSource {
    var onFrame: (@Sendable (CameraFrame) -> Void)? { didSet { pump.receiver = onFrame } }
    var onTrouble: ((String?) -> Void)?
    var onWorldLost: (() -> Void)?

    private let pump = DemoPump()
    private lazy var preview = DemoPreview { [weak self] in self?.turned() }
    private(set) var things: [Thing] = []

    var kind: FieldKind { didSet { if kind != oldValue { turned() } } }
    init(kind: FieldKind) { self.kind = kind }

    private var camera: SceneCamera { Self.camera(upright: preview.turns == 1, kind) }

    private nonisolated static func camera(upright: Bool, _ kind: FieldKind) -> SceneCamera {
        let size = kind == .paper ? SheetSize(width: 27.5, depth: 22) : SheetSize(width: 28.5, depth: 21)
        // Upright only the short side of the picture spans the field, so the phone has to stand farther away
        return upright ? SceneCamera(height: 28, dist: 22.5, size: size, roll: 90, f: 0.74, width: 960, tall: 720, aim: 0.42)
            : SceneCamera(height: 19, dist: 20, size: size, roll: 0, f: 0.74, width: 960, tall: 720, aim: 0.42)
    }

    /// Where the corners really are, for the director
    var corners: [Vec2] { kind == .paper ? camera.corners : Self.marks.map { camera.see(Vec3($0.1.x, $0.1.y, 0)) } }

    /// By hand nobody sets them in a perfect rectangle
    private static let marks: [(PieceColor, Vec2)] = [(.gelb, Vec2(0.4, 0.7)), (.gruen, Vec2(28.5, 0)), (.blau, Vec2(28, 21)), (.rot, Vec2(0, 20.2))]
    /// A mark that somebody has knocked over
    var fallen: Int?
    /// The marks stand 7 cm apart, too near for a field
    var tight = false
    /// How much too high the table is measured at first, cm: the lid of a box beside the field
    var lift: Double { get { pump.lift } set { pump.lift = newValue } }
    /// How far the reflection of the window has wandered, cm
    private var glide = 0.0

    /// Everything a picture is drawn from, for one moment
    private struct Setup: Sendable { var camera: SceneCamera, marks: [Thing], board: Board? }
    private func setup() -> Setup {
        guard kind == .table else { return Setup(camera: camera, marks: [], board: nil) }
        var board = Board()
        board.window!.x0 = -70 + glide; board.window!.x1 = 20 + glide
        return Setup(camera: camera, marks: Self.marks.enumerated().map { i, m in
            if tight { return .pawn(m.0, 11 + m.1.x / 4, 7 + m.1.y / 3, height: 2.5) }
            return i == fallen ? .fallen(m.0, m.1.x, m.1.y, turn: 0.9) : .pawn(m.0, m.1.x, m.1.y, height: 2.5)
        }, board: board)
    }

    // MARK: Scenes

    private nonisolated static func shoot(_ things: [Thing], _ setup: Setup) async -> DemoPump.Scene {
        await Task.detached(priority: .userInitiated) {
            let all = setup.marks + things
            return DemoPump.Scene(image: render(setup.camera, all, light: .day, noise: 0, board: setup.board),
                                  depth: roughDepth(renderDepth(setup.camera, all), setup.camera), camera: setup.camera.pose)
        }.value
    }

    /// How far somebody has pushed the sheet with everything on it, cm. The picture stays the same, the place in the room
    /// does not: for the app this is a camera that has moved along.
    var push = Vec2(0, 0)

    /// Radians by which the world has been turned since the start
    private var heading = 0.0

    /// As when ARKit does not find the place again: the picture stays, the coordinates begin anew with another heading
    func loseWorld() async {
        heading += 2.1
        pump.forgetPlane()
        await show(things)
        onWorldLost?()
    }

    private func present(_ scene: DemoPump.Scene) {
        var scene = scene
        scene.camera.transform[12] -= push.x / 100
        scene.camera.transform[14] += push.y / 100
        let t = scene.camera.transform, c = cos(heading), s = sin(heading)
        for i in 0..<4 {
            scene.camera.transform[4 * i] = c * t[4 * i] + s * t[4 * i + 2]
            scene.camera.transform[4 * i + 2] = c * t[4 * i + 2] - s * t[4 * i]
        }
        pump.scene = scene
        preview.show(PictureFile.cgImage(scene.image))
    }

    /// Only the newest order gets into the picture. A slower one, taken before the window turned, would show the sheet
    /// from a place where the camera no longer is.
    private var order = 0

    func show(_ new: [Thing]) async {
        things = new
        order += 1
        let mine = order, scene = await Self.shoot(new, setup())
        if mine == order { present(scene) }
    }

    /// The sun goes on: the reflection wanders over the table while nobody touches anything
    func moveLight() async {
        for _ in 0..<8 {
            glide += 5
            await show(things)
            try? await Task.sleep(for: .milliseconds(100))
        }
    }

    /// A hand comes in, and when it leaves other things lie there
    func pass(_ new: [Thing]) async {
        let old = things, before = setup(), steps = 9
        things = new
        order += 1
        glide += 6
        let mine = order, after = setup()
        let scenes = await withTaskGroup(of: (Int, DemoPump.Scene).self) { group in
            for i in 0...(2 * steps) {
                let k = Double(i) / Double(steps), way = k < 1 ? k : 2 - k // 0 outside, 1 over the sheet
                let hand = Thing.hand(15.5 + 3 * sin(k * 3), -13 + 21 * way * (2 - way), lift: 3.5 - 1.5 * way)
                let scene = i == 2 * steps ? new : (k < 1 ? old : new) + [hand]
                group.addTask { (i, await Self.shoot(scene, k < 1 ? before : after)) }
            }
            return await group.reduce(into: [Int: DemoPump.Scene]()) { $0[$1.0] = $1.1 }
        }
        for i in 0...(2 * steps) {
            guard !Task.isCancelled, mine == order, let scene = scenes[i] else { return }
            present(scene)
            try? await Task.sleep(for: .milliseconds(55))
        }
    }

    private func turned() {
        Task { await show(things) }
    }

    // MARK: FrameSource

    func makePreview() -> UIView { preview }
    var quarterTurns: Int { preview.turns }

    func start() {
        pump.start()
        if pump.scene == nil { turned() }
    }

    func pause() { pump.stop() }
    func idle(_ on: Bool) { pump.idle = on }

    /// Paper only. As good as Vision is on real pictures: a few px off
    func suggestCorners() async -> [Vec2]? {
        try? await Task.sleep(for: .milliseconds(900))
        guard kind == .paper, things.isEmpty else { return nil }
        return zip(camera.corners, [Vec2(3, -2), Vec2(-4, 1), Vec2(2, 3), Vec2(-1, -3)]).map { Vec2($0.x + $1.x, $0.y + $1.y) }
    }

    func holdLook(_ hold: Bool) {}

    func photo() async -> Data? {
        guard let image = pump.scene?.image else { return nil }
        return await Task.detached { PictureFile.jpeg(image) }.value
    }

    var facts: [String] { ["Demo: berechnete Bilder, 960 × 720, \(kind == .paper ? "Küchenpapier" : "Hütchen auf Holz"), mit Tiefe wie von LiDAR"] }
}

/// Sends the present scene again and again, each time with fresh noise
private final class DemoPump: @unchecked Sendable {
    struct Scene: Sendable {
        var image: PixelImage
        var depth: DepthMap
        var camera: CameraPose
    }

    private let queue = DispatchQueue(label: "wuerfelradar.demo", qos: .userInitiated)
    private let lock = NSLock()
    private var _receiver: (@Sendable (CameraFrame) -> Void)?
    private var _scene: Scene?
    private var _idle = false
    private var _lift = 0.0
    private var timer: DispatchSourceTimer?
    private var noise: [Float] = []
    private var _keeper = PlaneKeeper()

    func forgetPlane() { lock.withLock { _keeper = PlaneKeeper() } }

    var receiver: (@Sendable (CameraFrame) -> Void)? {
        get { lock.withLock { _receiver } }
        set { lock.withLock { _receiver = newValue } }
    }
    var idle: Bool {
        get { lock.withLock { _idle } }
        set { lock.withLock { _idle = newValue } }
    }
    var lift: Double {
        get { lock.withLock { _lift } }
        set { lock.withLock { _lift = newValue } }
    }
    var scene: Scene? {
        get { lock.withLock { _scene } }
        set { lock.withLock { _scene = newValue } }
    }

    func start() {
        guard timer == nil else { return }
        let new = DispatchSource.makeTimerSource(queue: queue)
        new.schedule(deadline: .now(), repeating: 0.05)
        new.setEventHandler { [weak self] in self?.tick() }
        new.resume()
        timer = new
    }

    func stop() {
        timer?.cancel()
        timer = nil
    }

    private func tick() {
        guard !idle, let receiver, let scene else { return }
        var plane = lock.withLock { _keeper.see(scene.depth, camera: scene.camera) }
        plane?.point.y += lift / 100
        receiver(CameraFrame(time: CACurrentMediaTime(), image: noisy(scene.image), depth: scene.depth, camera: scene.camera, plane: plane, tracking: .normal))
    }

    /// With vector functions, because a loop over three million numbers would take too long in a debug build
    private func noisy(_ image: PixelImage) -> PixelImage {
        let n = image.pixels.count, spare = 9973
        if noise.count < n + spare {
            var random = SceneRandom(7)
            let piece = (0..<50_021).map { _ in Float(3 * (-2 * log(1 - random.next())).squareRoot() * cos(2 * .pi * random.next())) }
            noise = []
            while noise.count < n + spare { noise += piece }
        }
        var values = [Float](repeating: 0, count: n), out = image, low: Float = 0, high: Float = 255
        vDSP_vfltu8(image.pixels, 1, &values, 1, vDSP_Length(n))
        noise.withUnsafeBufferPointer { vDSP_vadd(values, 1, $0.baseAddress! + Int.random(in: 0..<spare), 1, &values, 1, vDSP_Length(n)) }
        vDSP_vclip(values, 1, &low, &high, &values, 1, vDSP_Length(n))
        vDSP_vfixru8(values, 1, &out.pixels, 1, vDSP_Length(n))
        return out
    }

    deinit { timer?.cancel() }
}

private final class DemoPreview: UIView {
    private let picture = CALayer()
    private let onTurn: () -> Void
    /// The demo phone turns with the window
    private(set) var turns = 1

    init(onTurn: @escaping () -> Void) {
        self.onTurn = onTurn
        super.init(frame: .zero)
        backgroundColor = .black
        layer.addSublayer(picture)
        look()
    }

    required init?(coder: NSCoder) { nil }

    func show(_ image: CGImage?) {
        CATransaction.begin()
        CATransaction.setDisableActions(true)
        picture.contents = image
        CATransaction.commit()
        setNeedsLayout()
    }

    private func look() {
        let size = window?.bounds.size ?? CGSize(width: 390, height: 844), new = size.width > size.height ? 0 : 1
        guard new != turns else { return }
        turns = new
        onTurn()
    }

    override func didMoveToWindow() {
        super.didMoveToWindow()
        look()
    }

    override func layoutSubviews() {
        super.layoutSubviews()
        look()
        let w = 960.0, h = 720.0, across = turns == 1 ? h : w, down = turns == 1 ? w : h
        let k = min(bounds.width / across, bounds.height / down)
        CATransaction.begin()
        CATransaction.setDisableActions(true)
        picture.bounds = CGRect(x: 0, y: 0, width: w * k, height: h * k)
        picture.position = CGPoint(x: bounds.midX, y: bounds.midY)
        picture.transform = CATransform3DMakeRotation(CGFloat(turns) * .pi / 2, 0, 0, 1)
        CATransaction.commit()
    }
}
