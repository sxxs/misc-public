// swift-tools-version: 5.9
import PackageDescription

// Loops over pixels are about fifty times slower without optimisation, and Xcode starts debug builds on the phone
let fast: [SwiftSetting] = [.unsafeFlags(["-O"], .when(configuration: .debug))]
let targets: [Target] = [
    .target(name: "RadarTypes", swiftSettings: fast),
    .target(name: "RadarVision", dependencies: ["RadarTypes"], swiftSettings: fast),
    .target(name: "RadarGame", dependencies: ["RadarTypes"], swiftSettings: fast),
    // What the app writes down, and how to compute a recorded picture again
    .target(name: "RadarLog", dependencies: ["RadarTypes", "RadarVision"], swiftSettings: fast),
    // Ray traced pictures for the tests and the demo. Has camera mathematics of its own and must never import RadarVision.
    .target(name: "RadarScene", dependencies: ["RadarTypes"], swiftSettings: fast),
    .testTarget(name: "RadarVisionTests", dependencies: ["RadarVision", "RadarScene", "RadarTypes"]),
    .testTarget(name: "RadarGameTests", dependencies: ["RadarGame", "RadarTypes"]),
    .testTarget(name: "RadarLogTests", dependencies: ["RadarLog", "RadarVision", "RadarScene", "RadarTypes"]),
    .testTarget(name: "RadarFlowTests", dependencies: ["RadarVision", "RadarGame", "RadarScene", "RadarTypes"]),
]

let package = Package(
    name: "RadarKit",
    platforms: [.iOS(.v17), .macOS(.v14), .macCatalyst(.v17)],
    products: [.library(name: "RadarKit", targets: ["RadarTypes", "RadarVision", "RadarGame", "RadarLog", "RadarScene"])],
    targets: targets
)
