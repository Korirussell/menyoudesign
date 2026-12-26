#if DEBUG
import UIKit

final class SampleKitchen: Kitchen {
    static let photo = picture("sample-photo")
    static let cutout = picture("sample-cutout")
    var dishes: [Dish] = [
        dish("d1", "ben", "Caramel Banana Croffle", .cooked, days: 0, bites: ["cam"], reviews: [typed("cam", "ok this is SO spicy, 10/10", [Comeback(id: "c1", who: "ben", kind: .typed, words: "you asked for it", recording: nil, levels: nil)]), typed("dee", "chef's kiss! who taught you??"), typed("eli", "a little burnt... still good")], plate: "diner", stickers: [Sticker(id: "sparkle", x: 290, y: 226, turn: 12)]),
        dish("d2", "cam", "Croffle, the photo", .dorm, days: 0, bites: [], reviews: []),
        dish("d3", "me", "Last night's croffle", .takeout, days: 1, bites: ["ben", "cam"], reviews: []),
        dish("d4", "dee", "Almost gone pancakes", .cooked, days: 1, bites: ["ben", "cam", "eli"], reviews: [])
    ]
    var faces: [String: Data] = [:]
    var mySounds: [String: String]?
    var mySqueak = 45.0
    var eaters: [String: Set<String>] = [:]
    var voices: ((String) -> [String: String]?)?
    var tapes: ((String) -> Data?)?
    var spoken: ((String) async -> Data?)?
    private var takesSounds: Bool { voices != nil && !isOld }
    var hasCamera = true
    var newFace = ""

    static let key = "SAMPLEKEY123"
    enum Signal { case good, slow, drops, none, loses, stumbles }
    private let alone, full: Bool
    var isOld = false
    var hidden: Set<String> = []
    private var left = false
    private var joinIds: Set<String> = [], postIds: [String: String] = [:]
    private let signal: Signal
    var group = "Maple Street"
    var race: Race?
    var devourLeft: Bool?
    var gold: Gold?
    var answers: [String: () throws -> Data] = [:]
    var social: ((String, [String: Any]) throws -> Data?)?
    var season: ((inout Feed, [String: Any]) -> Void)?
    var pictures: ((String) -> Data?)?
    var won: ((Dish) -> [String: Double])?
    private static let friendly = ["whoseCode", "nameFree", "signUp", "username", "friends"]
    var ateAfter: [String: [String: Double]] = [:]
    var keepsTime = false
    var nextId: (() -> String)?
    var isSlow = false, hasNoGold = false, isNew = false, isNameless = false
    var devouredElsewhere = false
    var people: [(String, String, Hat)] = [("me", "Ana", .classic), ("ben", "Ben", .mango), ("cam", "Cam", .blueberry), ("dee", "Dee", .tomato), ("eli", "Eli", .pepper)]

    init(alone: Bool = false, pair: Bool = false, crowd: Bool = false, full: Bool = false, signal: Signal = .good) {
        self.alone = alone
        self.full = full
        self.signal = signal
        if alone { dishes = [] }
        if pair { sitTwo() }
        if crowd { fillTheRoom() }
    }

    private func sitTwo() {
        people = Array(people.prefix(2))
        let two = people.map(\.0)
        dishes = dishes.filter { two.contains($0.who) }
        for i in dishes.indices {
            dishes[i].bites.removeAll { !two.contains($0) }
            dishes[i].reviews.removeAll { !two.contains($0.who) }
        }
    }

    private func fillTheRoom() {
        people += [("fay", "Bartholomew Wolfe IV", .matcha), ("gus", "WWWWWWWWWWWWWWWWWWWW", .mango), ("hal", "Jo", .classic)]
        let long = "WWWWW super crispy loaded nachos supreme"
        let everyone = people.dropFirst().map(\.0)
        let loud = String(repeating: "WHO MADE THIS ", count: 6).prefix(80)
        dishes.insert(Self.dish("d5", "gus", long, .dorm, days: 0, bites: Array(everyone.prefix(5)), reviews: everyone.filter { $0 != "gus" }.map { Self.typed($0, String(loud), [Comeback(id: "x" + $0, who: "gus", kind: .typed, words: String(loud.prefix(60)), recording: nil, levels: nil)]) }, plate: "tray"), at: 0)
        dishes.insert(Self.dish("d6", "fay", "", .takeout, days: 0, bites: [], reviews: [], ending: ".jpg"), at: 1)
        dishes += (7...20).map { Self.dish("d\($0)", everyone[$0 % everyone.count], "Leftover number \($0)", .cooked, days: 1 + $0 / 8, bites: [], reviews: [], plate: PlateStyle.allCases[$0 % 6].rawValue) }
    }

    private var lost: Set<String> = []

    @MainActor func ask(_ what: String, _ body: [String: Any], files: [Upload], key: String?) async throws -> Data {
        let answer = try await cook(what, body, files: files)
        let losable = what == "feed" ? !lost.isDisjoint(with: ["review", "comeback"]) : ["join", "signUp", "post", "leave", "review", "comeback"].contains(what)
        if signal == .loses, losable, lost.insert(what).inserted { throw Unreachable() }
        return answer
    }

    @MainActor private func cook(_ what: String, _ body: [String: Any], files: [Upload]) async throws -> Data {
        if signal == .slow { try await Task.sleep(for: .seconds(4)) }
        if signal == .stumbles, what == "review", lost.insert(what).inserted { throw Unreachable() }
        if signal == .none || signal == .drops && what != "feed" { throw Unreachable() }
        if left, ["leave", "feed", "post"].contains(what) { throw Refused(reason: "unknown_chef") }
        if isOld, ["report", "hide", "unhide", "unreview"].contains(what) { throw Refused(reason: "unknown_ask") }
        if ["post", "review", "comeback", "join", "signUp", "makeGroup"].contains(what), "\(body["words"] ?? "")\(body["name"] ?? "")\(body["storyWords"] ?? "")\(body["setting"] ?? "")".lowercased().contains("rude") { throw Refused(reason: "bad_words") }
        if social == nil, Self.friendly.contains(what) { throw Refused(reason: "unknown_ask") }
        if let answer = try social?(what, body) { return answer }
        switch what {
        case "week", "stats":
            guard let answer = answers[what] else { throw Refused(reason: "unknown_ask") }
            return try answer()
        case "group":
            guard body["code"] as? String == "SAMPLE" else { throw Refused(reason: "unknown_group") }
            return Data(#"{"name":"\#(group)","size":\#(full ? 8 : 4)}"#.utf8)
        case "join", "signUp":
            left = false
            if joinIds.insert(body["joinId"] as? String ?? "").inserted, joinIds.count > 1 { people.append(("twin", "Ana again", .classic)) }
            for file in files { faces["faces/me-" + file.name] = file.data }
            return Data(#"{"key":"\#(Self.key)"}"#.utf8)
        case "face":
            newFace = "-" + UUID().uuidString
            for file in files { faces["faces/me-" + file.name + newFace] = file.data }
            people[0].2 = Hat(rawValue: body["hat"] as? String ?? "") ?? .classic
        case "feed":
            run()
            let members = people.prefix(alone ? 1 : people.count).enumerated().map { i, person in Member(id: person.0, name: person.1, closed: "faces/\(person.0)-closed" + (person.0 == "me" ? newFace : ""), open: "faces/\(person.0)-open" + (person.0 == "me" ? newFace : ""), hat: person.2, sounds: !takesSounds ? nil : person.0 == "me" ? mySounds : voices?(person.0), takesSounds: takesSounds, squeak: !takesSounds ? nil : i == 0 ? mySqueak : Double(i * 37 % 101)) }
            let taught: [String] = members.flatMap { Array(($0.sounds ?? [:]).values) }, dishes = seen, files = taught + members.flatMap { [$0.closed, $0.open] } + dishes.map(\.photo) + dishes.flatMap { $0.setting.compactMap(\.photo) } + dishes.flatMap { $0.reviews.flatMap(\.thread).compactMap(\.recording) + [$0.story?.recording].compactMap { $0 } }
            var feed = Feed(me: "me", group: group, code: "SAMPLE", anyFoodFrom: nil, cookingOnly: false, pushOn: false, members: members, dishes: dishes, links: Dictionary(files.map { ($0, $0) }) { one, _ in one }, hidden: hidden.filter { $0.hasPrefix("chef:") }.map { String($0.dropFirst(5)) })
            feed.devourLeft = devourLeft
            feed.gold = gold
            season?(&feed, body)
            feed.hidden?.sort()
            let packer = JSONEncoder()
            packer.outputFormatting = .sortedKeys
            feed.version = String(try packer.encode(feed).hashValue)
            if let version = feed.version, body["have"] as? String == version { return Data(#"{"same":true,"version":"\#(version)"}"#.utf8) }
            return try packer.encode(feed)
        case "leave": left = true
        case "squeak":
            guard takesSounds else { throw Refused(reason: "unknown_ask") }
            guard let squeak = body["squeak"] as? Int, (0...100).contains(squeak) else { throw Refused(reason: "bad_squeak") }
            mySqueak = Double(squeak)
        case "sounds":
            if !takesSounds { throw Refused(reason: "unknown_ask") }
            guard body["none"] as? Bool != true else { mySounds = nil; break }
            if let drop = body["drop"] as? [String] { drop.forEach { mySounds?[$0] = nil }; break }
            guard !files.isEmpty, files.allSatisfy({ Self.sounds.contains($0.name) && $0.data.count <= 100_000 }) else { throw Refused(reason: "bad_sound") }
            guard mySounds != nil || Self.sounds.prefix(3).allSatisfy(files.map(\.name).contains) else { throw Refused(reason: "first_three") }
            mySounds = (mySounds ?? [:]).merging(files.map { file in
                let path = "sounds/\(UUID().uuidString)-\(file.name).m4a"
                faces[path] = file.data
                return (file.name, path)
            }) { $1 }
        case "eat":
            guard takesSounds else { throw Refused(reason: "unknown_ask") }
            let mark = spot(body), on = body["on"] as? Bool == true
            guard let line = said[mark] else { throw Refused(reason: "unknown_thing") }
            guard line != "me" else { throw Refused(reason: "own_line") }
            eaters[mark, default: []].remove("me")
            if on { eaters[mark, default: []].insert("me") }
            return try JSONSerialization.data(withJSONObject: ["eaten": eaten(mark, by: line), "iAte": on])
        case "report", "hide":
            let mark = spot(body)
            if what == "hide" || body["about"] as? String != "chef" { hidden.insert(mark) }
        case "unhide": hidden.remove("chef:\(body["who"] ?? "")")
        case "note": if body["kind"] as? String == "reported" { hidden.insert("dish:\(body["dish"] ?? "")") }
        case "untape": for i in dishes.indices where dishes[i].id == body["dish"] as? String { dishes[i].setting.removeAll { $0.kind == .photo } }
        case "unpost": dishes.removeAll { $0.id == body["dish"] as? String }
        case "unreview": for i in dishes.indices where dishes[i].id == body["dish"] as? String { dishes[i].reviews.removeAll { $0.who == "me" } }
        case "post":
            let ticket = body["postId"] as? String ?? ""
            if let there = postIds[ticket], let i = dishes.firstIndex(where: { $0.id == there }) { dishes.remove(at: i) }
            let ending = files[0].type == "image/png" ? ".png" : ".jpg"
            dishes.insert(Self.dish(nextId?() ?? "d\(dishes.count + 1)", "me", body["name"] as? String ?? "", FoodSource(rawValue: body["source"] as? String ?? "") ?? .cooked, days: 0, bites: [], reviews: [], ending: ending, plate: body["plate"] as? String), at: 0)
            faces[dishes[0].photo] = files[0].data
            var setting = try JSONDecoder().decode([Setting].self, from: JSONSerialization.data(withJSONObject: body["setting"] ?? []))
            for i in setting.indices {
                guard let file = files.first(where: { setting[i].kind == .photo && $0.name == "taped" }) else { continue }
                setting[i].photo = "tables/\(UUID().uuidString)"
                faces[setting[i].photo!] = file.data
            }
            dishes[0].setting = setting
            if !isOld { dishes[0].serving = (body["serving"] as? String).flatMap(Fare.init) }
            if let kind = (body["storyKind"] as? String).flatMap(LineKind.init) { dishes[0].story = Story(kind: kind, words: body["storyWords"] as? String, recording: keep(files.filter { $0.name == "story" }), levels: body["storyLevels"] as? [Double]) }
            postIds[ticket] = dishes[0].id
            return Data(#"{"id":"\#(dishes[0].id)"}"#.utf8)
        case "garnish":
            if let i = dishes.firstIndex(where: { $0.id == body["dish"] as? String }), let stickers = body["stickers"] { dishes[i].stickers = try JSONDecoder().decode([Sticker].self, from: JSONSerialization.data(withJSONObject: stickers)) }
        case "review":
            guard let i = dishes.firstIndex(where: { $0.id == body["dish"] as? String }) else { break }
            let review = Review(who: "me", kind: files.isEmpty ? .typed : .voice, words: body["words"] as? String, recording: keep(files), levels: body["levels"] as? [Double], comebacks: [], at: Date.now.ISO8601Format())
            dishes[i].reviews = dishes[i].reviews.filter { $0.who != "me" } + [review]
        case "comeback":
            guard let i = dishes.firstIndex(where: { $0.id == body["dish"] as? String }), let r = dishes[i].reviews.firstIndex(where: { $0.who == body["review"] as? String }) else { break }
            let old = dishes[i].reviews[r].comebacks ?? []
            dishes[i].reviews[r].comebacks = (old.last?.who == "me" ? old.dropLast() : old) + [Comeback(id: UUID().uuidString, who: "me", kind: files.isEmpty ? .typed : .voice, words: body["words"] as? String, recording: keep(files), levels: body["levels"] as? [Double], at: Date.now.ISO8601Format())]
        case "uncomeback":
            for i in dishes.indices { for r in dishes[i].reviews.indices { dishes[i].reviews[r].comebacks?.removeAll { $0.id == body["comeback"] as? String } } }
        case "bite":
            if let i = dishes.firstIndex(where: { $0.id == body["dish"] as? String }) { return bite(i, body["size"] as? String) }
        default: break
        }
        return Data("{}".utf8)
    }

    private func spot(_ body: [String: Any]) -> String {
        switch body["about"] as? String {
        case "photo": "photo:\(body["dish"] ?? "")"
        case "story": "story:\(body["dish"] ?? "")"
        case "dish": "dish:\(body["dish"] ?? "")"
        case "review": "review:\(body["dish"] ?? ""):\(body["who"] ?? "")"
        case "comeback": "comeback:\(body["comeback"] ?? "")"
        default: "chef:\(body["who"] ?? "")"
        }
    }

    private static let mostEaten = 5, sounds = ["ba", "ki", "mo", "wee", "nom", "yah", "boo", "pip"]

    private func eaten(_ mark: String, by who: String) -> Int { (who == "me" ? 0 : ("ate" + mark).utf8.reduce(7) { ($0 * 31 + Int($1)) % 9973 } % Self.mostEaten) + (eaters[mark]?.count ?? 0) }

    private var said: [String: String] {
        dishes.reduce(into: [:]) { said, dish in
            if dish.story != nil { said["story:" + dish.id] = dish.who }
            for review in dish.reviews {
                said["review:\(dish.id):\(review.who)"] = review.who
                review.comebacks?.forEach { said["comeback:" + $0.id] = $0.who }
            }
        }
    }

    private func counted(_ dish: Dish) -> Dish {
        var dish = dish, minutes = 0.0
        let start = (try? Date(dish.at, strategy: .iso8601)) ?? .now, gap = min(4, max(0, Date.now.timeIntervalSince(start)) / 60 / Double(dish.reviews.flatMap(\.thread).count + 1))
        func stamp() -> String { minutes += gap; return (start + minutes * 60).ISO8601Format() }
        func marks(_ mark: String, _ who: String) -> (Int, Bool) { (eaten(mark, by: who), eaters[mark]?.contains("me") == true) }
        if dish.story != nil { (dish.story!.eaten, dish.story!.iAte) = marks("story:" + dish.id, dish.who) }
        for r in dish.reviews.indices {
            (dish.reviews[r].eaten, dish.reviews[r].iAte) = marks("review:\(dish.id):\(dish.reviews[r].who)", dish.reviews[r].who)
            dish.reviews[r].at = dish.reviews[r].at ?? stamp()
            for c in (dish.reviews[r].comebacks ?? []).indices {
                let line = dish.reviews[r].comebacks![c]
                (dish.reviews[r].comebacks![c].eaten, dish.reviews[r].comebacks![c].iAte) = marks("comeback:" + line.id, line.who)
                dish.reviews[r].comebacks![c].at = line.at ?? stamp()
            }
        }
        return dish
    }

    private var seen: [Dish] {
        func shown(_ who: String) -> Bool { !hidden.contains("chef:" + who) }
        return dishes.filter { shown($0.who) && !hidden.contains("dish:" + $0.id) }.map { dish in
            var dish = dish
            if hidden.contains("photo:" + dish.id) { dish.setting.removeAll { $0.kind == .photo } }
            dish.reviews = dish.reviews.filter { shown($0.who) && !hidden.contains("review:\(dish.id):\($0.who)") }.map { review in
                var review = review
                review.comebacks = review.comebacks?.filter { shown($0.who) && !hidden.contains("comeback:" + $0.id) }
                return review
            }
            return takesSounds ? counted(dish) : dish
        }
    }

    private func keep(_ files: [Upload]) -> String? {
        guard let sound = files.first else { return nil }
        let path = "reviews/\(UUID().uuidString).m4a"
        faces[path] = sound.data
        return path
    }

    struct Race { let dish: String; var coming: [(who: String, after: Double, size: BiteSize)]; let wait: Double; var began: Date? }

    private func run() {
        guard var race, dishes.contains(where: { $0.id == race.dish }) else { return }
        race.began = race.began ?? .now
        let passed = Date.now.timeIntervalSince(race.began!)
        for friend in race.coming where friend.after <= passed { eat(race.dish, friend.who, friend.size, after: friend.after) }
        race.coming.removeAll { $0.after <= passed }
        self.race = race
    }

    func eat(_ dish: String, _ who: String, _ size: BiteSize, after: Double?) {
        guard let i = dishes.firstIndex(where: { $0.id == dish }), !dishes[i].bites.contains(who) else { return }
        dishes[i].bites.append(who)
        ateAfter[dish, default: [:]][who] = after
        dishes[i].biteSizes?[who] = size
        guard let friends = dishes[i].tableFor, dishes[i].clean == false, friends.count >= Share.fewest, friends.allSatisfy(dishes[i].bites.contains) else { return }
        dishes[i].clean = true
        guard !isSlow, let after else { return }
        let seconds = max(1, after - (race?.wait ?? 0)), dish = dishes[i]
        dishes[i].cleanIn = seconds
        if seconds < gold?.seconds ?? .infinity { gold = Gold(dish: dish.id, who: dish.who, name: dish.name, photo: dish.photo, serving: dish.serving, seconds: seconds) }
    }

    private func bite(_ i: Int, _ size: String?) -> Data {
        run()
        let asked = size.flatMap(BiteSize.init) ?? .chomp, size: BiteSize = devouredElsewhere ? .chomp : asked
        if asked == .devour, devourLeft != nil { devourLeft = false }
        let start = keepsTime ? dishes[i].called : race.flatMap { $0.dish == dishes[i].id ? $0.began : nil }
        eat(dishes[i].id, "me", size, after: start.map { Date.now.timeIntervalSince($0) })
        struct Bitten: Encodable { let size: BiteSize; let devourLeft, clean: Bool?; let cleanIn: Double?; let won: [Won] }
        struct Won: Encodable { let group: String, cleanIn: Double }
        return try! JSONEncoder().encode(Bitten(size: size, devourLeft: devourLeft, clean: dishes[i].clean, cleanIn: dishes[i].cleanIn, won: (won?(dishes[i]) ?? [:]).map { Won(group: $0, cleanIn: $1) }))
    }

    @MainActor func file(_ link: String) async throws -> Data {
        if let face = faces[link] { return face }
        if link.hasPrefix("faces/"), let face = Bundle.main.url(forResource: "sample-" + link.dropFirst(6), withExtension: "png").flatMap({ try? Data(contentsOf: $0) }) { return face }
        if let spoken = await spoken?(link) { return spoken }
        if let picture = pictures?(link) ?? tapes?(link) { return picture }
        if link.contains("faces/") { return UIImage(resource: link.hasSuffix("open") ? .chefOpen : .chefClosed).pngData()! }
        return (link.hasSuffix(".png") ? Self.cutout : Self.photo).pngData()!
    }

    private static func picture(_ name: String) -> UIImage { UIImage(contentsOfFile: Bundle.main.path(forResource: name, ofType: "webp")!)! }
    private static func typed(_ who: String, _ words: String, _ comebacks: [Comeback] = []) -> Review { Review(who: who, kind: .typed, words: words, recording: nil, levels: nil, comebacks: comebacks) }

    private static func dish(_ id: String, _ who: String, _ name: String, _ source: FoodSource, days: Int, bites: [String], reviews: [Review], ending: String? = nil, plate: String? = nil, stickers: [Sticker] = []) -> Dish {
        Dish(id: id, who: who, name: name, photo: "dishes/\(id)" + (ending ?? (id == "d2" ? ".jpg" : ".png")), at: Date.now.addingTimeInterval(-Double(days * 86400 + 720)).ISO8601Format(), source: source, daysAgo: days, bites: bites, biteSizes: bites.isEmpty ? [:] : [bites[0]: .devour], plate: plate, stickers: stickers, reviews: reviews)
    }
}
#endif
