#if DEBUG
import UIKit

@MainActor
final class MadeUpKitchen: Kitchen {
    struct Chef { let name: String, hat: Hat, closed, open: Data? }
    private struct Somebody: Codable { let id, name: String, hat: Hat }
    private struct Memory: Codable {
        var day: String, people: [Somebody], dishes: [Dish], newFace: String, hidden: Set<String>, devourLeft: Bool, pushOn: Bool
        var gold: Gold?, ateAfter: [String: [String: Double]], friends: SampleFriends.Memory, plans: [MadeUpPlan], unserved: [Dish], mySounds: [String: String]?, mySqueak: Double?, eaters: [String: Set<String>]?
    }
    private static let home = URL.applicationSupportDirectory.appending(path: "made-up"), book = home.appending(path: "memory.json"), shelf = home.appending(path: "files")
    private static let quiet: Set<String> = ["feed", "note", "find", "week", "stats", "nameFree", "whoseCode", "link", "scanCode"], files: Set<String> = ["signUp", "face", "post", "review", "comeback", "sounds"]
    private static let takes = Duration.milliseconds(300), keptPosts = 12, laterPosts = ["f1", "f9", "f7"]

    private(set) var kitchen = SampleKitchen()
    private(set) var friends: SampleFriends!
    private(set) var pushOn = false
    var plans: [MadeUpPlan] = []
    var unserved: [Dish] = []
    private var bundled: Set<String> = [], written: Set<String> = []

    init() { setUp() }

    static func greet(_ chef: Chef) {
        let new = MadeUpKitchen()
        new.kitchen.people[0].1 = chef.name
        new.kitchen.people[0].2 = chef.hat
        new.friends.memory.username = Joining.tidy(username: chef.name.count < Joining.usernameLength.lowerBound ? chef.name + "_cooks" : chef.name)
        if let closed = chef.closed, let open = chef.open { (new.kitchen.faces["faces/me-closed"], new.kitchen.faces["faces/me-open"]) = (closed, open) }
        new.writeFiles(again: true)
        new.remember()
    }

    static func forget() {
        ChefKey.isMadeUp = true
        ChefKey.saved = nil
        ChefKey.forgetJoin()
        Pantry.clear()
        UserDefaults.pocket.removePersistentDomain(forName: UserDefaults.madeUp)
        ChefKey.isMadeUp = false
        try? FileManager.default.removeItem(at: home)
        MadeUpNotes.forget()
    }

    func ask(_ what: String, _ body: [String: Any], files: [Upload], key: String?) async throws -> Data {
        try? await Task.sleep(for: Self.takes)
        let changed = carryOut()
        if what == "leave" {
            try? FileManager.default.removeItem(at: Self.home)
            MadeUpNotes.forget()
            setUp()
            return Data("{}".utf8)
        }
        if what == "pushOn" || what == "pushOff" {
            pushOn = what == "pushOn"
            if pushOn { plans.forEach(note) } else { MadeUpNotes.forget() }
        }
        let answer = try await kitchen.ask(what, body, files: files, key: key)
        if what == "signUp" { kitchen.people[0].2 = Hat(rawValue: body["hat"] as? String ?? "") ?? .classic }
        react(to: what, body, answer)
        if Self.files.contains(what) { writeFiles(again: what == "signUp") }
        if changed || !Self.quiet.contains(what) { remember() }
        return answer
    }

    func file(_ link: String) async throws -> Data { try await kitchen.file(link) }

    private func setUp() {
        kitchen = SampleKitchen()
        SampleDay.full.lay(on: kitchen)
        bundled = Set(kitchen.faces.keys)
        written = []
        plans = []
        pushOn = false
        kitchen.answers["stats"] = nil
        kitchen.keepsTime = true
        kitchen.nextId = { UUID().uuidString.lowercased() }
        let friends = SampleFriends(in: kitchen, wishes: [])
        friends.taken = ["taken"]
        friends.memory.asks = ["jo"]
        friends.memory.asked = []
        self.friends = friends
        let dress = kitchen.season
        kitchen.season = { [unowned self] in
            dress?(&$0, $1)
            $0.pushOn = pushOn
        }
        unserved = Self.laterPosts.compactMap { id in kitchen.dishes.first { $0.id == id } }
        kitchen.dishes.removeAll { $0.who == "me" || Self.laterPosts.contains($0.id) }
        setClocks()
        recall()
    }

    private func setClocks() {
        var minutes = 14.0
        for i in kitchen.dishes.indices {
            kitchen.dishes[i].at = Date.now.addingTimeInterval(-minutes * 60).ISO8601Format()
            kitchen.dishes[i].calledAt = kitchen.dishes[i].at
            minutes += 47 + Double(i * 13 % 40)
        }
    }

    private static var today: String { Date.now.formatted(.iso8601.year().month().day()) }

    private func recall() {
        guard let data = try? Data(contentsOf: Self.book), var memory = try? JSONDecoder().decode(Memory.self, from: data) else { return }
        for file in (try? FileManager.default.contentsOfDirectory(at: Self.shelf, includingPropertiesForKeys: nil)) ?? [] {
            let path = file.lastPathComponent.replacing("|", with: "/")
            kitchen.faces[path] = try? Data(contentsOf: file)
            written.insert(path)
        }
        if memory.day != Self.today { memory = tomorrow(after: memory) }
        kitchen.people = memory.people.map { ($0.id, $0.name, $0.hat) }
        (kitchen.dishes, kitchen.newFace, kitchen.hidden, kitchen.devourLeft, kitchen.gold, kitchen.ateAfter) = (memory.dishes, memory.newFace, memory.hidden, memory.devourLeft, memory.gold, memory.ateAfter)
        kitchen.mySounds = memory.mySounds
        kitchen.mySqueak = memory.mySqueak ?? Squeak.usual
        kitchen.eaters = memory.eaters ?? [:]
        (friends.memory, plans, unserved, pushOn) = (memory.friends, memory.plans, memory.unserved, memory.pushOn)
        _ = carryOut()
    }

    private func tomorrow(after memory: Memory) -> Memory {
        var memory = memory
        let old = Set(memory.dishes.map(\.id)), mine = memory.dishes.filter { $0.who == "me" }.prefix(Self.keptPosts).map { dish in
            var dish = dish
            dish.daysAgo = dish.called.map { Calendar.current.dateComponents([.day], from: Calendar.current.startOfDay(for: $0), to: .now).day ?? 0 } ?? 0
            return dish
        }
        memory.dishes = (kitchen.dishes + mine).sorted { $0.at > $1.at }
        memory.friends.finished.subtract(memory.friends.finished.filter { key in old.contains { key.hasPrefix($0) } && !mine.contains { key.hasPrefix($0.id) } })
        memory.ateAfter = memory.ateAfter.filter { dish in mine.contains { $0.id == dish.key } }
        (memory.unserved, memory.plans, memory.devourLeft, memory.day) = (unserved, [], true, Self.today)
        return memory
    }

    private func remember() {
        let memory = Memory(day: Self.today, people: kitchen.people.map { Somebody(id: $0.0, name: $0.1, hat: $0.2) }, dishes: kitchen.dishes, newFace: kitchen.newFace, hidden: kitchen.hidden, devourLeft: kitchen.devourLeft ?? true, pushOn: pushOn, gold: kitchen.gold, ateAfter: kitchen.ateAfter, friends: friends.memory, plans: plans, unserved: unserved, mySounds: kitchen.mySounds, mySqueak: kitchen.mySqueak, eaters: kitchen.eaters)
        try? FileManager.default.createDirectory(at: Self.home, withIntermediateDirectories: true)
        try? JSONEncoder().encode(memory).write(to: Self.book, options: .atomic)
    }

    private func writeFiles(again: Bool) {
        try? FileManager.default.createDirectory(at: Self.shelf, withIntermediateDirectories: true)
        for (path, data) in kitchen.faces where !written.contains(path) && !bundled.contains(path) || again && path.hasPrefix("faces/me-") {
            try? data.write(to: Self.shelf.appending(path: path.replacing("/", with: "|")), options: .atomic)
            written.insert(path)
        }
    }
}
#endif
