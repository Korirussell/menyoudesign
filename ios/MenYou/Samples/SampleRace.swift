#if DEBUG
import Foundation

extension SampleDay {
    private static let steps: [Double] = [1.6, 3, 4.8, 7.4, 9.5, 11.2]

    func startRace(on kitchen: SampleKitchen) {
        let isMine = self == .race, id = UserDefaults.standard.string(forKey: "raced") ?? (isMine ? "f4" : "f2"), wanted = UserDefaults.standard.integer(forKey: "guests")
        if wanted > 6 { kitchen.people.append(("ivy", "Ivy", .mango)) }
        guard var dish = kitchen.dishes.first(where: { $0.id == id }) else { return }
        dish.at = Date.now.ISO8601Format()
        dish.calledAt = dish.at
        (dish.bites, dish.biteSizes, dish.reviews, dish.setting, dish.story) = ([], [:], [], [], nil)
        kitchen.dishes = [dish] + kitchen.dishes.filter { $0.id != id }
        if isMine { dish.who = "me" }
        dish.setTable(for: kitchen.people.map(\.0))
        if wanted > 0 { dish.tableFor = Array(dish.tableFor!.prefix(wanted)) }
        kitchen.dishes[0] = dish
        kitchen.isSlow = ProcessInfo.processInfo.arguments.contains("-slowplate")
        if let best = UserDefaults.standard.string(forKey: "best").flatMap(Double.init), let old = kitchen.gold { kitchen.gold = Gold(dish: old.dish, who: old.who, name: old.name, photo: old.photo, serving: old.serving, seconds: best) }
        let wait = UserDefaults.standard.double(forKey: "wait"), friends = dish.tableFor!.filter { $0 != "me" }
        kitchen.race = SampleKitchen.Race(dish: id, coming: friends.enumerated().map { i, friend in (who: friend, after: wait + Self.steps[min(i * Self.steps.count / max(1, friends.count), 5)] + Double(i) * 0.1, size: friend == "noor" ? .devour : .chomp) }, wait: wait)
    }
}

extension SampleKitchen {
    func serveGold() {
        guard let i = dishes.firstIndex(where: { $0.id == "f8" }), let table = dishes[i].tableFor else { return }
        dishes[i].bites += table.filter { !dishes[i].bites.contains($0) }
        dishes[i].clean = true
        dishes[i].cleanIn = 19
        gold = Gold(dish: "f8", who: dishes[i].who, name: dishes[i].name, photo: dishes[i].photo, serving: nil, seconds: 19)
    }
}

extension SampleKitchen {
    var week: Week {
        let mine = dishes.first { $0.id == "f4" } ?? dishes.first { $0.who == "me" } ?? dishes[0], times = [1.6, 3, 4.8, 7.4, 9.5, 11.2], friends = people.map(\.0).filter { $0 != "me" }
        let bites = zip(friends, times).map { Week.Bite(who: $0, size: $0 == "noor" ? .devour : .chomp, after: $1) }
        let gold = Week.Plate(dish: mine.id, who: mine.who, name: mine.name, photo: mine.photo, serving: nil, seconds: 11.2, bites: bites)
        return Week(monday: "2026-12-21", gold: hasNoGold ? nil : gold, firstBite: Week.FirstBite(who: "ben", count: 6), mostDevoured: Week.Devoured(who: "dee", dish: "f2", name: isNameless ? "" : "Strawberry cake", count: 3), comeback: Week.Comeback(who: "cam", faster: 1240), links: [mine.photo: mine.photo])
    }

    var stats: Stats {
        guard !isNew else { return Stats(fastest: nil, usual: nil, firstBites: 0, devoursGot: 0, devoursGiven: 0, times: []) }
        return Stats(fastest: Stats.Fastest(dish: "f4", name: "Pesto and way too much cheese", at: "2026-12-23T19:35:00Z", seconds: 11.2), usual: 2520, firstBites: 4, devoursGot: 3, devoursGiven: 5, times: [Stats.Time(part: "evening", plates: 9, usual: 1500), Stats.Time(part: "morning", plates: 4, usual: 3300)])
    }
}

extension Dish {
    mutating func setTable(for people: [String]) {
        tableFor = people.filter { $0 != who }
        calledAt = at
        clean = tableFor!.count >= Share.fewest && tableFor!.allSatisfy(bites.contains)
    }
}
#endif
