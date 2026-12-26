// swift-tools-version: 5.9
import PackageDescription
import Foundation

// RADAR_ONLY=vision|game builds one half while the other is under construction
let only = ProcessInfo.processInfo.environment["RADAR_ONLY"]
var targets: [Target] = [.target(name: "RadarTypes")]
if only != "game" {
    targets += [.target(name: "RadarVision", dependencies: ["RadarTypes"]),
                .testTarget(name: "RadarVisionTests", dependencies: ["RadarVision", "RadarTypes"])]
}
if only != "vision" {
    targets += [.target(name: "RadarGame", dependencies: ["RadarTypes"]),
                .testTarget(name: "RadarGameTests", dependencies: ["RadarGame", "RadarTypes"])]
}

let package = Package(
    name: "RadarKit",
    platforms: [.iOS(.v17), .macOS(.v14)],
    products: [.library(name: "RadarKit", targets: targets.filter { !$0.isTest }.map(\.name))],
    targets: targets
)
