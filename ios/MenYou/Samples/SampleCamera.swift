#if DEBUG
import UIKit

extension SampleKitchen {
    static func cut(_ photo: UIImage) async -> Shot {
        await Task.detached {
            let things = ["sample-thing-plate", "sample-thing-tray"].compactMap { UIImage(named: $0)?.cgImage }
            var shot = CutOut.cut(photo, along: things.first)
            shot.things = Task { things.compactMap { CutMask($0) } }
            return shot
        }.value
    }

    func giveOldFaces(to friends: [String]) {
        for who in friends {
            for open in [true, false] { faces["faces/\(who)-\(open ? "open" : "closed")"] = FaceCut.oval(from: Self.selfie(open: open)).pngData() }
        }
    }

    static func selfie(open: Bool) -> UIImage { UIImage(named: open ? "sample-selfie-open.jpg" : "sample-selfie-closed.jpg")! }
}
#endif
