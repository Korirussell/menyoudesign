import SwiftUI

struct Muncher: View {
    let face: Face
    let size: Double
    @Environment(\.accessibilityReduceMotion) private var still

    var body: some View {
        TimelineView(.animation(minimumInterval: 0.22, paused: still)) { clock in
            ChefHead(face: face, size: size, wide: Int(clock.date.timeIntervalSinceReferenceDate / 0.22) % 2 == 0)
        }
    }
}
