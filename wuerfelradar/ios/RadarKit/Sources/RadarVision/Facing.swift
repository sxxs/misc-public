import Foundation
import RadarTypes

public extension Sheet {
    /// The same sheet of paper, with the front edge on the side where the other sheet has it. Whoever sets the corners
    /// anew in the middle of a round may stand somewhere else by now, and the edge nearest to the camera would turn the
    /// stored pattern round. The size tells whether the paper itself has been turned.
    /// Both sheets have to lie in the same world.
    func facing(like other: Sheet) -> Sheet {
        let wanted = V(other.back)
        return (0..<4).map(turned).max { dot(V($0.back), wanted) < dot(V($1.back), wanted) }!
    }

    /// The same sheet of paper with another front edge: after one quarter the one on the right, after two the one at the back
    func turned(_ quarters: Int) -> Sheet {
        (0..<quarters).reduce(self) { s, _ in
            Sheet(size: SheetSize(width: s.size.depth, depth: s.size.width),
                  origin: Vec3(V(s.origin) + s.size.width / 100 * V(s.right)), right: s.back, back: Vec3(-V(s.right)), up: s.up)
        }
    }
}
