#if DEBUG
import UIKit

final class SampleKitchen: Kitchen {
    static let photo = picture("sample-photo")
    static let cutout = picture("sample-cutout")
    private var dishes: [Dish] = [
        dish("d1", "ben", "Caramel Banana Croffle", .cooked, days: 0, bites: ["cam"], reviews: [typed("cam", "ok this is SO spicy, 10/10", [Comeback(id: "c1", who: "ben", kind: .typed, words: "you asked for it", recording: nil, levels: nil)]), typed("dee", "chef's kiss! who taught you??"), typed("eli", "a little burnt... still good")], plate: "diner", stickers: [Sticker(id: "sparkle", x: 290, y: 226, turn: 12)]),
        dish("d2", "cam", "Croffle, the photo", .dorm, days: 0, bites: [], reviews: []),
        dish("d3", "me", "Last night's croffle", .takeout, days: 1, bites: ["ben", "cam"], reviews: []),
        dish("d4", "dee", "Almost gone pancakes", .cooked, days: 1, bites: ["ben", "cam", "eli"], reviews: [])
    ]
    var faces: [String: Data] = [:]
    var hasCamera = true
    private var newFace = ""

    static let key = "SAMPLEKEY123"
    enum Signal { case good, slow, drops, none, loses, stumbles }
    private let alone, full: Bool
    private var left = false
    private var joinIds: Set<String> = [], postIds: [String: String] = [:]
    private let signal: Signal
    private var people: [(String, String, Hat)] = [("me", "Ana", .classic), ("ben", "Ben", .mango), ("cam", "Cam", .blueberry), ("dee", "Dee", .tomato), ("eli", "Eli", .pepper)]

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

    func ask(_ what: String, _ body: [String: Any], files: [Upload], key: String?) async throws -> Data {
        let answer = try await cook(what, body, files: files)
        let losable = what == "feed" ? !lost.isDisjoint(with: ["review", "comeback"]) : ["join", "post", "leave", "review", "comeback"].contains(what)
        if signal == .loses, losable, lost.insert(what).inserted { throw Unreachable() }
        return answer
    }

    private func cook(_ what: String, _ body: [String: Any], files: [Upload]) async throws -> Data {
        if signal == .slow { try await Task.sleep(for: .seconds(4)) }
        if signal == .stumbles, what == "review", lost.insert(what).inserted { throw Unreachable() }
        if signal == .none || signal == .drops && what != "feed" { throw Unreachable() }
        if left, ["leave", "feed", "post"].contains(what) { throw Refused(reason: "unknown_chef") }
        switch what {
        case "group":
            guard body["code"] as? String == "SAMPLE" else { throw Refused(reason: "unknown_group") }
            return Data(#"{"name":"Maple Street","size":\#(full ? 8 : 4)}"#.utf8)
        case "join":
            left = false
            if joinIds.insert(body["joinId"] as? String ?? "").inserted, joinIds.count > 1 { people.append(("twin", "Ana again", .classic)) }
            for file in files { faces["faces/me-" + file.name] = file.data }
            return Data(#"{"key":"\#(Self.key)"}"#.utf8)
        case "face":
            newFace = "-" + UUID().uuidString
            for file in files { faces["faces/me-" + file.name + newFace] = file.data }
            people[0].2 = Hat(rawValue: body["hat"] as? String ?? "") ?? .classic
        case "feed":
            let members = people.prefix(alone ? 1 : people.count).map { Member(id: $0.0, name: $0.1, closed: "faces/\($0.0)-closed" + ($0.0 == "me" ? newFace : ""), open: "faces/\($0.0)-open" + ($0.0 == "me" ? newFace : ""), hat: $0.2) }
            let files = members.flatMap { [$0.closed, $0.open] } + dishes.map(\.photo) + dishes.flatMap { $0.reviews.flatMap(\.thread).compactMap(\.recording) }
            return try JSONEncoder().encode(Feed(me: "me", group: "Maple Street", code: "SAMPLE", anyFoodFrom: nil, cookingOnly: false, pushOn: false, members: members, dishes: dishes, links: Dictionary(uniqueKeysWithValues: files.map { ($0, $0) })))
        case "leave": left = true
        case "post":
            let ticket = body["postId"] as? String ?? ""
            if let there = postIds[ticket], let i = dishes.firstIndex(where: { $0.id == there }) { dishes.remove(at: i) }
            let ending = files[0].type == "image/png" ? ".png" : ".jpg"
            dishes.insert(Self.dish("d\(dishes.count + 1)", "me", body["name"] as? String ?? "", FoodSource(rawValue: body["source"] as? String ?? "") ?? .cooked, days: 0, bites: [], reviews: [], ending: ending, plate: body["plate"] as? String), at: 0)
            faces[dishes[0].photo] = files[0].data
            postIds[ticket] = dishes[0].id
            return Data(#"{"id":"\#(dishes[0].id)"}"#.utf8)
        case "garnish":
            if let i = dishes.firstIndex(where: { $0.id == body["dish"] as? String }), let stickers = body["stickers"] { dishes[i].stickers = try JSONDecoder().decode([Sticker].self, from: JSONSerialization.data(withJSONObject: stickers)) }
        case "review":
            guard let i = dishes.firstIndex(where: { $0.id == body["dish"] as? String }) else { break }
            let review = Review(who: "me", kind: files.isEmpty ? .typed : .voice, words: body["words"] as? String, recording: keep(files), levels: body["levels"] as? [Double], comebacks: [])
            dishes[i].reviews = dishes[i].reviews.filter { $0.who != "me" } + [review]
        case "comeback":
            guard let i = dishes.firstIndex(where: { $0.id == body["dish"] as? String }), let r = dishes[i].reviews.firstIndex(where: { $0.who == body["review"] as? String }) else { break }
            let old = dishes[i].reviews[r].comebacks ?? []
            dishes[i].reviews[r].comebacks = (old.last?.who == "me" ? old.dropLast() : old) + [Comeback(id: UUID().uuidString, who: "me", kind: files.isEmpty ? .typed : .voice, words: body["words"] as? String, recording: keep(files), levels: body["levels"] as? [Double])]
        case "uncomeback":
            for i in dishes.indices { for r in dishes[i].reviews.indices { dishes[i].reviews[r].comebacks?.removeAll { $0.id == body["comeback"] as? String } } }
        case "bite":
            if let i = dishes.firstIndex(where: { $0.id == body["dish"] as? String }) { add(body["size"] as? String, to: i) }
        case "swat":
            if let i = dishes.firstIndex(where: { $0.id == body["dish"] as? String }), let who = body["who"] as? String { dishes[i].swatted?.append(who) }
        default: break
        }
        return Data("{}".utf8)
    }

    private func keep(_ files: [Upload]) -> String? {
        guard let sound = files.first else { return nil }
        let path = "reviews/\(UUID().uuidString).m4a"
        faces[path] = sound.data
        return path
    }

    private func add(_ size: String?, to i: Int) {
        guard !dishes[i].bites.contains("me") else { return }
        dishes[i].bites.append("me")
        dishes[i].biteSizes?["me"] = size.flatMap(BiteSize.init)
    }

    func file(_ link: String) async throws -> Data {
        if let face = faces[link] { return face }
        if link.hasPrefix("faces/"), let face = Bundle.main.url(forResource: "sample-" + link.dropFirst(6), withExtension: "png").flatMap({ try? Data(contentsOf: $0) }) { return face }
        if link.hasPrefix("faces/") { return UIImage(resource: link.hasSuffix("open") ? .chefOpen : .chefClosed).pngData()! }
        return (link.hasSuffix(".png") ? Self.cutout : Self.photo).pngData()!
    }

    private static func picture(_ name: String) -> UIImage { UIImage(contentsOfFile: Bundle.main.path(forResource: name, ofType: "webp")!)! }
    private static func typed(_ who: String, _ words: String, _ comebacks: [Comeback] = []) -> Review { Review(who: who, kind: .typed, words: words, recording: nil, levels: nil, comebacks: comebacks) }

    private static func dish(_ id: String, _ who: String, _ name: String, _ source: FoodSource, days: Int, bites: [String], reviews: [Review], ending: String? = nil, plate: String? = nil, stickers: [Sticker] = []) -> Dish {
        Dish(id: id, who: who, name: name, photo: "dishes/\(id)" + (ending ?? (id == "d2" ? ".jpg" : ".png")), at: Date.now.addingTimeInterval(-Double(days * 86400 + 720)).ISO8601Format(), source: source, daysAgo: days, bites: bites, biteSizes: bites.isEmpty ? [:] : [bites[0]: .devour], swatted: [], plate: plate, stickers: stickers, reviews: reviews)
    }
}
#endif
