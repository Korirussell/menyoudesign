#if DEBUG
import Foundation

final class SampleFriends {
    static var heldUp = FriendCode(code: "MRTNRTNRTNRTNRTNRTN2", endsAt: nil)
    private static let link = "KYSRNKYS", answers = 4.0, handles = ["me": "ana"]
    struct Room: Codable { let id: String; var name: String; var members: [String]; var waiting: [String] = [] }
    struct Seat: Codable { let group, name, from: String, people: [String] }
    unowned let kitchen: SampleKitchen
    private let strangers: [(id: String, name: String, hat: Hat, common: Int)] = [("mika", "Mika", .mango, 2), ("jo", "Jo", .pepper, 1), ("lee", "Lee", .matcha, 3), ("ava", "Ava", .tomato, 2), ("max", "Max", .blueberry, 0), ("zoe", "Zoe", .classic, 1)]
    private var username: String?, findable = true
    private var friends: [String], asks: [String], asked: [String], blocked: [String] = [], invites: [Seat]
    private(set) var groups: [Room]
    struct Promise: Codable { let who: String, group: String?, at: Date }
    struct Memory: Codable {
        var username: String?, findable = true
        var friends: [String], asks: [String], asked: [String], blocked: [String], invites: [Seat], groups: [Room]
        var promised: [Promise] = [], times: [String: Double] = [:], finished: Set<String> = []
    }
    var taken = ["taken", "kori"]
    private var promised: [Promise] = []
    private var times: [String: Double] = [:]
    private var finished: Set<String> = []
    private let page: Int

    init(in kitchen: SampleKitchen, wishes: [String]) {
        self.kitchen = kitchen
        let everyone = kitchen.people.map(\.0).filter { $0 != "me" }, isNew = wishes.contains("-nofriends")
        username = wishes.contains("-nousername") ? nil : Self.handles["me"]
        page = wishes.contains("-pages") ? 4 : 30
        friends = isNew ? [] : everyone
        asks = isNew ? [] : ["mika", "jo"]
        asked = isNew ? [] : ["lee"]
        invites = isNew ? [] : [Seat(group: "soup", name: "Sunday Soup", from: "ben", people: ["ben", "ava", "max"])]
        let first = Array(everyone.prefix(4)), second = everyone.enumerated().filter { [0, 2, 4].contains($0.offset) }.map(\.element)
        groups = isNew ? [] : [Room(id: "maple", name: "Maple Street", members: ["me"] + first, waiting: everyone.dropFirst(5).prefix(1).map { $0 }), Room(id: "night", name: "3am Kitchen", members: ["me"] + second)]
        if isNew {
            kitchen.people = [kitchen.people[0]]
            kitchen.dishes = []
        }
        kitchen.social = { [unowned self] in try answer($0, $1) }
        kitchen.season = { [unowned self] in dress(&$0, $1) }
        kitchen.voices = SampleVoices.paths
        kitchen.tapes = SampleVoices.file
        kitchen.won = { [unowned self] in wins(of: $0) }
        if let gold = kitchen.gold { for group in groups { times[gold.dish + group.id] = gold.seconds } }
    }

    var memory: Memory {
        get { Memory(username: username, findable: findable, friends: friends, asks: asks, asked: asked, blocked: blocked, invites: invites, groups: groups, promised: promised, times: times, finished: finished) }
        set { (username, findable, friends, asks, asked, blocked, invites, groups, promised, times, finished) = (newValue.username, newValue.findable, newValue.friends, newValue.asks, newValue.asked, newValue.blocked, newValue.invites, newValue.groups, newValue.promised, newValue.times, newValue.finished) }
    }

    func name(_ id: String) -> String { kitchen.people.first { $0.0 == id }?.1 ?? strangers.first { $0.id == id }?.name ?? "" }
    private func hat(_ id: String) -> Hat { kitchen.people.first { $0.0 == id }?.2 ?? strangers.first { $0.id == id }?.hat ?? .classic }

    private func standing(_ id: String) -> Person.Standing { friends.contains(id) ? .friends : asks.contains(id) ? .asks : asked.contains(id) ? .asked : .none }

    private func card(_ id: String) -> Person {
        Person(id: id, name: name(id), username: Self.handles[id] ?? name(id).lowercased() + "_cooks", hat: hat(id), standing: standing(id), common: strangers.first { $0.id == id }?.common ?? 2)
    }

    private func meet(_ id: String) {
        asks.removeAll { $0 == id }
        asked.removeAll { $0 == id }
        if !friends.contains(id) { friends.append(id) }
        if !kitchen.people.contains(where: { $0.0 == id }) { kitchen.people.append((id, name(id), hat(id))) }
    }

    private func part(from id: String) {
        for list in [\SampleFriends.friends, \.asks, \.asked] { self[keyPath: list].removeAll { $0 == id } }
        promised.removeAll { $0.who == id && $0.group == nil }
    }

    private func keepPromises() {
        for promise in promised where Date.now.timeIntervalSince(promise.at) > Self.answers {
            if let i = groups.firstIndex(where: { $0.id == promise.group }) {
                groups[i].waiting.removeAll { $0 == promise.who }
                groups[i].members.append(promise.who)
            } else if promise.group == nil { meet(promise.who) }
        }
        promised.removeAll { Date.now.timeIntervalSince($0.at) > Self.answers }
    }

    private func tie(_ who: String) throws -> Data { try JSONSerialization.data(withJSONObject: ["who": who, "name": name(who), "standing": standing(who).rawValue]) }

    private func check(_ username: String) throws {
        guard username.wholeMatch(of: /[a-z0-9_]{3,20}/) != nil else { throw Refused(reason: "bad_username") }
        if taken.contains(username) { throw Refused(reason: "username_taken") }
    }

    private func seat(_ who: [String], in i: Int) throws {
        guard who.allSatisfy(friends.contains) else { throw Refused(reason: "not_friends") }
        let new = who.filter { !groups[i].members.contains($0) && !groups[i].waiting.contains($0) }
        guard groups[i].members.count + groups[i].waiting.count + new.count <= Crew.most else { throw Refused(reason: "group_full") }
        groups[i].waiting += new
        promised += new.enumerated().map { Promise(who: $1, group: groups[i].id, at: .now + Double($0)) }
    }

    private func answer(_ what: String, _ body: [String: Any]) throws -> Data? {
        keepPromises()
        let who = body["who"] as? String ?? "", group = body["group"] as? String, words = (body["words"] as? String ?? "").lowercased()
        switch what {
        case "whoseCode": throw Refused(reason: "unknown_code")
        case "nameFree": try check(body["username"] as? String ?? "")
        case "signUp":
            try check(body["username"] as? String ?? "")
            username = body["username"] as? String
            kitchen.people[0].1 = body["name"] as? String ?? ""
            return nil
        case "username":
            try check(body["username"] as? String ?? "")
            username = body["username"] as? String
        case "findable": findable = body["on"] as? Bool == true
        case "friends":
            let seats = invites.map { seat in Invite(group: seat.group, name: seat.name, from: name(seat.from), people: seat.people.map(card)) }
            return try JSONEncoder().encode(Contacts(username: username, findable: findable, friends: friends.sorted { name($0) < name($1) }.map(card), asks: asks.map(card), asked: asked.map(card), invites: seats, blocked: blocked.map(card)))
        case "find":
            let people = (kitchen.people.dropFirst().map(\.0) + strangers.map(\.id)).filter { !blocked.contains($0) }.map(card).filter { $0.name.lowercased().hasPrefix(words) || $0.username?.hasPrefix(words) == true }
            return try JSONEncoder().encode(["people": people.reduce(into: [Person]()) { if !$0.contains($1) { $0.append($1) } }])
        case "befriend":
            if standing(who) == .asks { meet(who) } else if standing(who) == .none {
                asked.insert(who, at: 0)
                promised.append(Promise(who: who, group: nil, at: .now))
            }
            return try tie(who)
        case "letGo": part(from: who)
        case "block":
            part(from: who)
            blocked.append(who)
            kitchen.people.removeAll { $0.0 == who }
        case "unblock": blocked.removeAll { $0 == who }
        case "scanCode": return try JSONEncoder().encode(FriendCode(code: String((0..<20).map { _ in "ABCDEFGHJKMNPQRSTUVWXYZ23456789".randomElement()! }), endsAt: Date.now.addingTimeInterval(600).ISO8601Format()))
        case "link": return try JSONEncoder().encode(FriendCode(code: Self.link, endsAt: nil))
        case "useCode":
            let code = body["code"] as? String
            if code == "LEELEE22" {
                if standing("lee") == .none { asked.append("lee") }
                return try tie("lee")
            }
            if code == Self.link { throw Refused(reason: "own_code") }
            guard code == Self.heldUp.code else { throw Refused(reason: "unknown_code") }
            meet("max")
            return try tie("max")
        case "makeGroup":
            let id = body["makeId"] as? String ?? ""
            if !groups.contains(where: { $0.id == id }) {
                guard let picked = body["who"] as? [String], !picked.isEmpty else { throw Refused(reason: "empty_group") }
                groups.append(Room(id: id, name: body["name"] as? String ?? "", members: ["me"]))
                try seat(picked, in: groups.count - 1)
            }
            return try JSONEncoder().encode(["id": id])
        case "invite":
            guard let i = groups.firstIndex(where: { $0.id == group }) else { throw Refused(reason: "unknown_group") }
            try seat(body["who"] as? [String] ?? [], in: i)
        case "answerInvite":
            guard let i = invites.firstIndex(where: { $0.group == group }) else { throw Refused(reason: "unknown_group") }
            let seat = invites.remove(at: i)
            if body["yes"] as? Bool == true {
                seat.people.forEach(meet)
                groups.append(Room(id: seat.group, name: seat.name, members: seat.people + ["me"]))
            }
        case "leaveGroup": groups.removeAll { $0.id == group }
        case "week":
            var week = kitchen.week
            week.group = group
            if group != "maple" { (week.gold, week.mostDevoured, week.comeback) = (nil, nil, nil) }
            return try groups.contains { $0.id == group } ? JSONEncoder().encode(week) : nil
        default: return nil
        }
        return Data("{}".utf8)
    }

    private func heats(of dish: Dish) -> [Heat] {
        guard dish.tableFor != nil else { return [] }
        return groups.filter { $0.members.contains(dish.who) && $0.members.contains("me") }.map { group in
            let table = group.members.filter { $0 != dish.who }, ate = table.filter(dish.bites.contains).count, isClean = table.count >= Share.fewest && ate == table.count, key = dish.id + group.id
            if isClean, finished.insert(key).inserted, let last = table.compactMap({ kitchen.ateAfter[dish.id]?[$0] }).max() { times[key] = max(1, (last - (kitchen.race?.wait ?? 0)).rounded(.down)) }
            return Heat(group: group.id, tableFor: table, size: table.count, ate: ate, clean: isClean, cleanIn: isClean ? times[key] : nil)
        }
    }

    private func gold(of group: Room) -> Gold? {
        let mine = kitchen.dishes.compactMap { dish in heats(of: dish).first { $0.group == group.id }?.cleanIn.map { (dish, $0) } }
        return mine.min { $0.1 < $1.1 }.map { dish, seconds in Gold(dish: dish.id, who: dish.who, name: dish.name, photo: dish.photo, serving: dish.serving, seconds: seconds) }
    }

    private func wins(of dish: Dish) -> [String: Double] { Dictionary(uniqueKeysWithValues: heats(of: dish).filter { $0.clean && $0.tableFor.contains("me") }.map { ($0.group!, $0.cleanIn ?? 0) }) }

    private func dress(_ feed: inout Feed, _ body: [String: Any]) {
        keepPromises()
        feed.username = username
        feed.friends = friends
        feed.asksWaiting = asks.count + invites.count
        feed.groups = groups.map { group in Crew(id: group.id, name: group.name, gold: gold(of: group), members: group.members, waiting: group.waiting.map { Crew.Guest(id: $0, name: name($0), hat: hat($0)) }) }
        feed.dishes = feed.dishes.filter { $0.who == "me" || friends.contains($0.who) }.map { dish in
            var dish = dish
            dish.races = heats(of: dish)
            if dish.races!.isEmpty, dish.who != "me" { dish.othersAte = 2 }
            return dish
        }
        if let before = body["before"] as? String { feed.dishes = Array(feed.dishes.drop { $0.at != before }.dropFirst()) }
        feed.more = feed.dishes.count > page
        feed.dishes = Array(feed.dishes.prefix(page))
    }
}
#endif
