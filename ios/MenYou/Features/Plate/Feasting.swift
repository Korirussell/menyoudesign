import SwiftUI

extension PlateStage {
    private static let savours = 2500.0, slowest = 500.0, together = 1900.0, chews = 2, stuffed = 1.22

    private var hungry: [String] { dish.bites.filter { !eaten.contains($0) } }

    func feastAfterALook() async throws {
        if !hungry.isEmpty { try await pause(Self.savours) }
        guard app.watchingTheFeed || isReplay else { return phase = .wait }
        phase = .feast
        showUnheard()
        for who in hungry where heads[who] == nil {
            food.eat(who, true)
            eaten.insert(who)
        }
        try await still ? fadeAway() : feast()
        phase = .look
        showUnheard()
        shine()
    }

    private func fadeAway() async throws {
        guard !hungry.isEmpty else { return }
        food.fade(hungry)
        eaten.formUnion(hungry)
        try await pause(700)
    }

    private func feast() async throws {
        let gap = min(Self.slowest, Self.together / Double(max(1, hungry.count - 1)))
        try await withThrowingTaskGroup(of: Void.self) { table in
            while !hungry.isEmpty || !eating.isEmpty {
                if let who = hungry.first(where: { !flying.contains($0) }) {
                    eating.insert(who)
                    eaten.insert(who)
                    table.addTask { @MainActor in try await self.eatShare(who) }
                    try await pause(gap)
                } else { try await pause(40) }
            }
            try await table.waitForAll()
        }
    }

    private func eatShare(_ who: String) async throws {
        guard let head = heads[who] else {
            food.eat(who, true)
            eating.remove(who)
            return
        }
        head.wear(app.face(who))
        if dish.isDrink { try await sipShare(who, head) } else if isDevouring(who) { await devour(who, head, quickly: true) } else { try await biteShare(who, head) }
        try await throwUp(who)
        eating.remove(who)
        settle(who)
    }

    private func biteShare(_ who: String, _ head: Head) async throws {
        head.stack(12)
        head.mouth(1)
        head.go(to: atBite(who))
        try await pause(190)
        head.mouth(0)
        food.eat(who, true)
        food.kick(1.1)
        cloth.eat(who)
        app.speaker.effect { Gibberish.crunch() }
        crumbs.burst(from: spot(who).at, 9, power: 0.9)
        for _ in 0..<Self.chews {
            try await pause(75)
            head.mouth(0.6)
            try await pause(75)
            head.mouth(0)
            crumbs.drop(from: spot(who).at, 1)
        }
    }

    private func sipShare(_ who: String, _ head: Head) async throws {
        head.stack(12)
        head.go(to: atBite(who))
        dip(who)
        try await pause(230)
        food.eat(who, true)
        cloth.eat(who)
        app.speaker.effect { Effects.slurp(pulls: Self.chews) }
        for _ in 0..<Self.chews {
            head.suck(true)
            food.kick(0.5)
            try await pause(110)
            head.suck(false)
            crumbs.drop(from: head.lips)
            try await pause(60)
        }
    }

    func throwUp(_ who: String) async throws {
        guard !still, let head = heads[who] else { return }
        let big = dish.bite(by: who) == .devour, away = head.home.x < Self.middle.x ? -1.0 : 1
        let lands = cloth.place(of: who).map { CGPoint(x: $0.x / scale + Self.middle.x, y: $0.y / scale + Self.middle.y) } ?? CGPoint(x: head.home.x, y: head.home.y + 60)
        straws.lift(who)
        head.stack(big ? 13 : 8)
        head.mouth(0)
        head.shake = big ? 8 : 5
        head.go(to: Head.Pose(x: (head.home.x + head.now.x) / 2, y: (head.home.y + head.now.y) / 2, r: 0, s: (big ? 1.35 : 1.1) * Self.stuffed))
        try await pause(big ? 300 : 190)
        head.shake = 0
        head.mouth(1)
        head.go { $0.r = away * 16 }
        head.kick(s: big ? 6 : 3)
        app.speaker.effect { [drink = dish.isDrink] in drink ? Effects.spit : Effects.cough(as: who) }
        crumbs.spray(from: head.lips, to: lands, big ? 44 : 22, wide: big ? 34 : 18)
        try await pause(250)
        cloth.splash(who)
        try await pause(big ? 260 : 150)
        head.mouth(0)
    }
}
