// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "nachspiel",
    platforms: [.macOS(.v14)],
    dependencies: [.package(path: "../../RadarKit")],
    targets: [
        // PictureFile.swift in here is a link to the file of the app: pictures are written and read by the same code
        .target(name: "NachspielKit", dependencies: ["RadarKit"]),
        .executableTarget(name: "nachspiel", dependencies: ["NachspielKit"]),
        .testTarget(name: "NachspielTests", dependencies: ["NachspielKit", "RadarKit"]),
    ]
)
