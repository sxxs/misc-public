import RadarTypes

/// Follows the marks when ARKit has lost its place a little. Looks once whenever the field comes to rest, because realign
/// costs as much as a whole look, and believes only two pictures that say the same.
public struct FieldFollower: Sendable {
    private var done = false, tries = 0
    private var proposal: Field?

    /// Greatest difference between the corners of two pictures, m
    private static let agree = 0.003
    private static let most = 6

    public init() {}

    /// The corrected field, nil if everything is where it was. `resting`: nothing in the field moves.
    public mutating func follow(_ field: Field, image: PixelImage, camera: CameraPose, look: TableLook?, settings: Settings, resting: Bool) -> Field? {
        guard field.kind == .table, resting else {
            self = FieldFollower()
            return nil
        }
        guard !done else { return nil }
        tries += 1
        let new = realign(field: field, image: image, camera: camera, look: look, settings: settings)
        guard let new else {
            done = proposal == nil || tries >= Self.most
            proposal = nil
            return nil
        }
        if let old = proposal, zip(old.corners, new.corners).allSatisfy({ length($0 - $1) < Self.agree }) {
            proposal = nil // and one more look whether it is right now
            return new
        }
        proposal = new
        done = tries >= Self.most
        return nil
    }
}

private extension Field {
    /// World, m
    var corners: [V] { outline.map { V(sheet.origin) + ($0.x * V(sheet.right) + $0.y * V(sheet.back)) / 100 } }
}
