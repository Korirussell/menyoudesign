import Foundation

struct Week: Codable, Equatable {
    struct Bite: Codable, Equatable { let who: String, size: BiteSize, after: Double }
    struct Plate: Codable, Equatable {
        let dish, who, name, photo: String
        let serving: Fare?
        let seconds: Double
        let bites: [Bite]?
    }
    struct FirstBite: Codable, Equatable { let who: String, count: Int }
    struct Devoured: Codable, Equatable { let who, dish: String, name: String?, count: Int }
    struct Comeback: Codable, Equatable { let who: String, faster: Double }
    let monday: String
    var gold: Plate?
    var firstBite: FirstBite?
    var mostDevoured: Devoured?
    var comeback: Comeback?
    let links: [String: String]?

    var isEmpty: Bool { gold == nil && firstBite == nil && mostDevoured == nil && comeback == nil }

    func without(_ hidden: [String]) -> Week {
        var week = self
        if let who = gold?.who, hidden.contains(who) { week.gold = nil }
        if let who = firstBite?.who, hidden.contains(who) { week.firstBite = nil }
        if let who = mostDevoured?.who, hidden.contains(who) { week.mostDevoured = nil }
        if let who = comeback?.who, hidden.contains(who) { week.comeback = nil }
        return week
    }

    @MainActor func awards(for app: AppState) -> [Award] {
        func name(_ who: String) -> String { who == app.feed?.me ? "You" : app.name(of: who) }
        func whose(_ who: String) -> String { who == app.feed?.me ? "your" : "\(app.name(of: who))'s" }
        func plate(_ name: String?) -> String { name.flatMap { $0.isEmpty ? nil : $0.lowercased() } ?? "plate" }
        return [
            firstBite.map { Award(who: $0.who, title: "first bite", why: "\(name($0.who)) got there first \($0.count == 1 ? "once" : "\($0.count) times")") },
            mostDevoured.map { Award(who: $0.who, title: "most devoured", why: "\($0.count == 1 ? "1 person" : "\($0.count) people") spent their Devour on \(whose($0.who)) \(plate($0.name))") },
            comeback.map { Award(who: $0.who, title: "comeback plate", why: "\(whose($0.who).capitalizedFirst) usual plate got \($0.faster.spoken) faster") }
        ].compactMap { $0 }.filter { app.member($0.who) != nil }
    }
}

struct Award: Identifiable {
    let who, title, why: String
    var id: String { title }
}

private extension String {
    var capitalizedFirst: String { prefix(1).uppercased() + dropFirst() }
}

extension AppState {
    private static let seenWeek = "seen-week"
    #if DEBUG
    static var pretendsSunday = false
    #else
    private static let pretendsSunday = false
    #endif

    var isSunday: Bool { Self.pretendsSunday || Calendar.current.component(.weekday, from: .now) == 1 }

    func lookBackAtTheWeek() {
        guard isSunday else { return week = nil }
        weekTask?.cancel()
        weekIsComing = true
        weekTask = Task {
            defer { weekIsComing = false }
            guard let answer = try? await kitchen.ask("week"), let all = try? JSONDecoder().decode(Week.self, from: answer), let feed else { return }
            let mine = all.without(feed.hidden ?? [])
            guard !mine.isEmpty else { return week = nil }
            week = mine
            pantry.borrow(mine.links ?? [:], for: feed, from: kitchen)
            guard UserDefaults.standard.string(forKey: Self.seenWeek) != mine.monday else { return }
            await waitForCalm()
            if !Task.isCancelled { openTheWeek() }
        }
    }

    func openTheWeek() {
        guard let week else { return }
        hush()
        UserDefaults.standard.set(week.monday, forKey: Self.seenWeek)
        watchingTheWeek = true
    }

    static func forgetTheWeek() { UserDefaults.standard.removeObject(forKey: seenWeek) }
}
