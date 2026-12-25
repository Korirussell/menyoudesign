import SwiftUI

extension PlateStage {
    private static let spins = 1.1, turnsAt = 0.56

    func celebrate() {
        let first = isReplay || !app.room.hasHeard(dish.cleanLine)
        guard first else { return }
        Task {
            try? await pause(850)
            guard shined else { return }
            if isGold { await gild() }
            guard shined else { return }
            guard !isReplay else { return replayed() }
            app.room.hear(dish.cleanLine)
            app.showTime(of: dish)
        }
    }

    var isGold: Bool { isReplay || app.feed?.gold?.dish == dish.id }
    var hasTurnedGold: Bool { app.room.hasHeard(dish.cleanLine) }

    private func gild() async {
        app.speaker.effect(Effects.chime)
        if still {
            wearGold()
            shout("golden!", color: Color(hex: 0xF5C445), edge: .pen)
            try? await pause(500)
            return
        }
        let turn = CAKeyframeAnimation(keyPath: "transform")
        turn.values = (0...24).map { step in
            var way = CATransform3DIdentity
            way.m34 = -1 / 900
            return NSValue(caTransform3D: CATransform3DRotate(way, Double(step) / 24 * 6 * .pi, 0, 1, 0))
        }
        turn.duration = Self.spins
        turn.timingFunction = CAMediaTimingFunction(controlPoints: 0.3, 0.1, 0.2, 1)
        plate.opacity = 0
        clean.add(turn, forKey: "spin")
        try? await pause(Self.turnsAt * 1000)
        wearGold()
        shout("golden!", color: Color(hex: 0xF5C445), edge: .pen)
        crumbs.gild(from: Self.middle)
        try? await pause((Self.spins - Self.turnsAt) * 1000)
        plate.opacity = 1
    }

    private func wearGold() {
        guard shined, let picture = Self.finished(for: dish, app: app, gold: true) else { return }
        clean.contents = picture
    }
}
