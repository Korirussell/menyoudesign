import SwiftUI

extension PlateStage {
    private static let savours = 2500.0, slowest = 500.0, together = 1900.0, chews = 2, stuffed = 1.22, pours = 0.5, above = 62.0, overPlate = 22.0, returning = 560.0, dives = 50.0, fadesFor = 900.0

    private var hungry: [String] { dish.bites.filter { !eaten.contains($0) } }

    func feastAfterALook() async throws {
        if !hungry.isEmpty { try await pause(Self.savours) }
        guard app.watchingTheFeed || isReplay else { return phase = .wait }
        phase = .feast
        showUnheard()
        for who in hungry where heads[who] == nil {
            food.eat(who, isClean)
            eaten.insert(who)
        }
        try await still ? fadeAway() : feast()
        phase = .look
        showUnheard()
        shine()
    }

    private func fadeAway() async throws {
        let eaters = hungry
        guard !eaters.isEmpty else { return }
        food.fade(eaters)
        eaten.formUnion(eaters)
        try await pause(Self.fadesFor)
        guard !isClean else { return }
        food.fade(eaters, false)
        try await pause(Self.fadesFor)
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
            food.eat(who, isClean)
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

    var isClean: Bool { app.feed?.isClean(dish) == true }
    private var outline: FoodOutline { app.pantry.outlines[dish.photo] ?? .rough }
    private var foodBox: CGRect { dish.isCutout ? outline.food(on: food.size) : CGRect(origin: .zero, size: food.size) }

    private var glassTop: CGRect {
        let brim = outline.brim, wide = (brim.right - brim.left) * food.size.width * Self.pours
        return CGRect(x: Self.middle.x + ((brim.left + brim.right) / 2 - 0.5) * food.size.width - wide / 2, y: Self.middle.y + (brim.y - 0.5) * food.size.height + 4, width: wide, height: 16)
    }

    private func leaning(over spot: CGPoint, side: Double, size: Double) -> Head.Pose {
        let lips = GivenBack.inside(CGPoint(x: spot.x + side * 22, y: spot.y - Self.above), reach: Self.overPlate, landing: Self.middle, middle: Self.middle)
        return Head.Pose(x: lips.x, y: lips.y - Head.toLips * size, r: side * 10, s: size)
    }

    func throwUp(_ who: String) async throws {
        guard food.isMissing(who), !isClean, let head = heads[who] else { return }
        guard !still else { return food.fade([who], false) }
        let big = dish.bite(by: who) == .devour, glass = glassTop, side = spot(who).side
        let visit = visit, onto = dish.isDrink ? CGPoint(x: glass.midX, y: glass.midY) : spot(who).at
        async let pieces = dish.isDrink ? [] : food.pieces(of: who, within: foodBox)
        straws.lift(who)
        head.stack(big ? 13 : 8)
        head.mouth(0)
        head.shake = big ? 8 : 5
        head.go(to: leaning(over: onto, side: side, size: (big ? 1.35 : 1.1) * Self.stuffed))
        try await pause(big ? 300 : 240)
        guard visit == self.visit else { return }
        head.shake = 0
        head.mouth(1)
        head.kick(s: big ? 6 : 3)
        app.speaker.effect { [drink = dish.isDrink] in drink ? Effects.spit : Effects.cough(as: who) }
        if dish.isDrink {
            crumbs.pourBack(from: head.lips, into: glass, big ? 36 : 18)
            try await pause(250)
            food.eat(who, false)
            noteReturn(of: who)
        } else {
            givenBack.give(await pieces, by: who)
            try await pause(Self.returning)
        }
        food.kick(big ? 1.6 : 0.8)
        try await pause(big ? 220 : 130)
        head.mouth(0)
    }

    func putBack(_ who: String) {
        food.eat(who, false, now: true)
        noteReturn(of: who)
    }

    private func noteReturn(of who: String) {
        #if DEBUG
        ThrowTally.shared.landed(isClosed: !food.isMissing(who))
        #endif
    }

    func finishTogether() {
        let left = food.left, visit = visit
        eating.formUnion(left)
        Task {
            if still { food.fade(left) } else {
                for who in left {
                    Task {
                        heads[who]?.stack(12)
                        if let head = heads[who], !flying.contains(who) { await biteAgain(head) }
                        if visit == self.visit { food.eat(who, true) }
                    }
                    try? await pause(Self.dives)
                }
            }
            try? await pause(700)
            guard visit == self.visit else { return }
            eating.subtract(left)
            for who in left where !flying.contains(who) { settle(who) }
            shine()
        }
    }
}
