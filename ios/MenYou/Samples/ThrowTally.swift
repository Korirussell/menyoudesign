#if DEBUG
import SwiftUI

@MainActor
@Observable
final class ThrowTally {
    static let shared = ThrowTally()
    private static let rim = 142.0
    static let isOn = ProcessInfo.processInfo.arguments.contains("-watchthrows")
    private(set) var throwers = 0
    private(set) var outside = 0
    private(set) var open = 0

    func saw(_ spot: CGPoint, size: CGSize, landing: CGPoint, middle: CGPoint) {
        guard Self.isOn else { return }
        let reach = hypot(size.width, size.height) / 2, far = hypot(spot.x - middle.x, spot.y - middle.y), lands = hypot(landing.x - middle.x, landing.y - middle.y)
        if far + reach > max(Self.rim, lands + reach + 1) { outside += 1 }
    }

    func landed(isClosed: Bool) {
        guard Self.isOn else { return }
        throwers += 1
        if !isClosed { open += 1 }
    }

    var words: String { "\(throwers) gave it back, \(outside) outside, \(open) still open" }
}

struct ThrowTallyText: View {
    var body: some View {
        if ThrowTally.isOn { Text(ThrowTally.shared.words).font(.system(size: 9)).frame(maxHeight: .infinity, alignment: .top).allowsHitTesting(false) }
    }
}
#endif
