import CoreMotion
import UIKit

@MainActor
final class Tilt {
    private static let most = 40.0, follows = 12.0, still = 0.01
    private let motion = CMMotionManager()
    private(set) var turn = 0.0
    var push: Double { sin(turn * .pi / 180) }

    func sense(_ on: Bool) {
        let on = on && motion.isDeviceMotionAvailable && !UIAccessibility.isReduceMotionEnabled
        guard on != motion.isDeviceMotionActive else { return }
        guard on else { return motion.stopDeviceMotionUpdates() }
        motion.deviceMotionUpdateInterval = 1.0 / 60
        motion.startDeviceMotionUpdates()
    }

    func tick(_ dt: Double) {
        let leaning = motion.isDeviceMotionActive ? motion.deviceMotion.map { asin(max(-1, min(1, $0.gravity.x))) * 180 / .pi } : nil
        let goal = max(-Self.most, min(Self.most, leaning ?? (UIAccessibility.isReduceMotionEnabled ? 0 : Self.pretend)))
        turn += (goal - turn) * min(1, dt * Self.follows)
        if abs(turn) < Self.still, goal == 0 { turn = 0 }
    }

#if DEBUG
    static var pretend = 0.0
#else
    private static let pretend = 0.0
#endif
}
