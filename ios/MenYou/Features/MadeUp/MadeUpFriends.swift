#if DEBUG
import Foundation

struct MadeUpPlan: Codable {
    enum What: Codable, Equatable { case bite(BiteSize), review(String), answer(on: String, String), nibble(String), befriend, serve }
    var id = UUID().uuidString
    let at: Date, dish: String, who: String, what: What
}

extension MadeUpKitchen {
    private static let firstBite = 6.0, gaps = 1.4...3.6, slowGaps = 7.0...14.0, asksAt = 40.0, servesAt = 65.0, answersIn = 5.0...8.0, nibblesIn = 3.0...14.0, nibblers = 2, mostEaters = 6, longestThread = 4
    private static let praise = ["ok wait, who taught you this??", "save me a plate next time", "this looks UNREAL", "i can smell it from here...", "10/10 no notes", "you made this?! in OUR kitchen?", "hmm... needs hot sauce", "i licked the screen"]
    private static let cheers = ["ok i need the recipe", "one sip and it's GONE", "that's so refreshing...", "what is IN this?!", "make me one next time"]
    private static let thanks = ["haha thank you chef!", "come over next time, there's more", "WAIT you really think so?", "ok but it was my first try...", "says the one who burns toast"]
    private static let replies = ["fair enough", "haha ok ok", "deal!", "prove it...", "i'm coming over RIGHT NOW"]

    func react(to what: String, _ body: [String: Any], _ answer: Data) {
        let dish = body["dish"] as? String ?? ""
        switch what {
        case "post":
            struct Posted: Decodable { let id: String }
            guard let id = try? JSONDecoder().decode(Posted.self, from: answer).id, let i = kitchen.dishes.firstIndex(where: { $0.id == id }) else { return }
            let eaters = eaters(besides: "me")
            kitchen.dishes[i].at = Date.now.ISO8601Format()
            kitchen.dishes[i].setTable(for: ["me"] + friends.memory.friends.filter(isShown))
            race(for: kitchen.dishes[i], eaters, from: Self.firstBite, gaps: Self.gaps, reviews: 2)
            if friends.memory.friends.allSatisfy({ $0 != "mika" }), !friends.memory.asks.contains("mika"), !plans.contains(where: { $0.what == .befriend }) { plan("", "mika", .befriend, in: Self.asksAt) }
            serveNext()
        case "review":
            nibble(at: "review:\(dish):me", on: dish)
            guard let cook = kitchen.dishes.first(where: { $0.id == dish })?.who, isShown(cook) else { return }
            plan(dish, cook, .answer(on: "me", Self.thanks.randomElement()!), in: .random(in: Self.answersIn))
        case "comeback":
            if let mine = kitchen.dishes.first(where: { $0.id == dish })?.lines.last(where: { $0 is Comeback && $0.who == "me" }) as? Comeback { nibble(at: "comeback:" + mine.id, on: dish) }
            guard let who = body["review"] as? String, let served = kitchen.dishes.first(where: { $0.id == dish }), served.reviews.first(where: { $0.who == who })?.comebacks?.count ?? 0 < Self.longestThread else { return }
            let other = who == "me" ? served.who : who
            plan(dish, other, .answer(on: who, Self.replies.randomElement()!), in: .random(in: Self.answersIn))
        default: break
        }
    }

    private func nibble(at mark: String, on dish: String) { for who in eaters(besides: "me").prefix(Self.nibblers) { plan(dish, who, .nibble(mark), in: .random(in: Self.nibblesIn)) } }
    private func isShown(_ who: String) -> Bool { !kitchen.hidden.contains("chef:" + who) }
    private func eaters(besides cook: String) -> [String] { Array(friends.memory.friends.filter { $0 != cook && isShown($0) }.shuffled().prefix(Self.mostEaters)) }

    private func serveNext() {
        guard let i = unserved.firstIndex(where: { friends.memory.friends.contains($0.who) && isShown($0.who) }) else { return }
        let dish = unserved[i]
        guard !plans.contains(where: { $0.what == .serve }) else { return }
        plan(dish.id, dish.who, .serve, in: Self.servesAt)
        race(for: dish, eaters(besides: dish.who), from: Self.servesAt + Self.slowGaps.lowerBound, gaps: Self.slowGaps, reviews: 1)
    }

    private func race(for dish: Dish, _ eaters: [String], from start: Double, gaps: ClosedRange<Double>, reviews: Int) {
        var when = start
        let hungry = eaters.randomElement(), said = (dish.isDrink ? Self.cheers : Self.praise).shuffled()
        for (i, who) in eaters.enumerated() {
            plan(dish.id, who, .bite(who == hungry ? .devour : .chomp), in: when)
            if i < reviews { plan(dish.id, who, .review(said[i]), in: when + 2) }
            when += .random(in: gaps)
        }
    }

    private func plan(_ dish: String, _ who: String, _ what: MadeUpPlan.What, in seconds: Double) {
        let new = MadeUpPlan(at: .now + seconds, dish: dish, who: who, what: what)
        plans.append(new)
        if case .nibble = what { return }
        if pushOn { note(new) }
    }

    func note(_ plan: MadeUpPlan) {
        let dish = kitchen.dishes.first { $0.id == plan.dish } ?? unserved.first { $0.id == plan.dish }
        MadeUpNotes.send(plan, from: friends.name(plan.who), about: dish)
    }

    func carryOut() -> Bool {
        let due = plans.filter { $0.at <= .now }.sorted { $0.at < $1.at }
        guard !due.isEmpty else { return false }
        plans.removeAll { $0.at <= .now }
        due.forEach(carryOut)
        kitchen.dishes.sort { $0.at > $1.at }
        return true
    }

    private func carryOut(_ plan: MadeUpPlan) {
        let i = kitchen.dishes.firstIndex { $0.id == plan.dish }
        switch plan.what {
        case .bite(let size):
            if let i, let called = kitchen.dishes[i].called { kitchen.eat(plan.dish, plan.who, size, after: plan.at.timeIntervalSince(called)) }
        case .review(let words):
            if let i, !kitchen.dishes[i].reviews.contains(where: { $0.who == plan.who }) { kitchen.dishes[i].reviews.append(Review(who: plan.who, kind: .typed, words: words, recording: nil, levels: nil, comebacks: [], at: plan.at.ISO8601Format())) }
        case .answer(let author, let words):
            guard let i, let r = kitchen.dishes[i].reviews.firstIndex(where: { $0.who == author }) else { return }
            kitchen.dishes[i].reviews[r].comebacks = (kitchen.dishes[i].reviews[r].comebacks ?? []) + [Comeback(id: plan.id, who: plan.who, kind: .typed, words: words, recording: nil, levels: nil, at: plan.at.ISO8601Format())]
        case .nibble(let mark): kitchen.eaters[mark, default: []].insert(plan.who)
        case .befriend:
            if !friends.memory.friends.contains(plan.who), !friends.memory.asks.contains(plan.who) { friends.memory.asks.append(plan.who) }
        case .serve:
            guard let k = unserved.firstIndex(where: { $0.id == plan.dish }) else { return }
            var dish = unserved.remove(at: k)
            dish.at = plan.at.ISO8601Format()
            (dish.bites, dish.biteSizes, dish.reviews) = ([], [:], [])
            dish.setTable(for: ["me"] + friends.memory.friends)
            kitchen.dishes.insert(dish, at: 0)
        }
    }
}
#endif
