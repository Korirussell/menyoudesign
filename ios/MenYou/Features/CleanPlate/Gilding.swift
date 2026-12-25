import SwiftUI

extension PlateStage {
    private static let spins = 1.1, turnsAt = 0.56, between = 5500.0

    func celebrate() {
        guard isReplay || justFinished != nil, !isCelebrating else { return }
        isCelebrating = true
        Task {
            defer { isCelebrating = false }
            try? await pause(850)
            guard shined else { return }
            if isReplay {
                await gild()
                if shined { replayed() }
                return
            }
            while shined, let heat = justFinished {
                if isGold(in: heat), !hasTurnedGold { await gild() }
                guard shined else { return }
                app.room.hear(dish.cleanLine(of: heat))
                app.showTime(of: dish, in: heat)
                if justFinished != nil { try? await pause(Self.between) }
            }
        }
    }

    private var justFinished: Heat? { dish.tables.first { $0.clean && !app.room.hasHeard(dish.cleanLine(of: $0)) } }
    private func isGold(in heat: Heat) -> Bool { app.feed?.gold(in: heat)?.dish == dish.id }
    var hasTurnedGold: Bool { dish.tables.contains { isGold(in: $0) && app.room.hasHeard(dish.cleanLine(of: $0)) } }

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
