#if DEBUG
import UIKit

extension SampleKitchen {
    static var things: [CutMask] { ["sample-thing-plate", "sample-thing-tray"].compactMap { UIImage(named: $0)?.cgImage.flatMap(CutMask.init) } }
    static func selfie(open: Bool) -> UIImage { UIImage(named: open ? "sample-selfie-open.jpg" : "sample-selfie-closed.jpg")! }
}
#endif
