import SwiftUI

enum Hat: String, Codable, CaseIterable {
    case classic, tomato, mango, matcha, blueberry, pepper

    var color: Color {
        switch self {
        case .classic: .white
        case .tomato: Color(hex: 0xF4B9B3)
        case .mango: .mango
        case .matcha: Color(hex: 0xC6E0BE)
        case .blueberry: Color(hex: 0x86B3DE)
        case .pepper: Color(hex: 0x8A8A8A)
        }
    }

    init(from decoder: any Decoder) throws {
        self = Hat(rawValue: try decoder.singleValueContainer().decode(String.self)) ?? .classic
    }
}

struct Member: Codable, Identifiable {
    let id, name, closed, open: String
    let hat: Hat
    var sounds: [String: String]?
    var takesSounds = false
    var squeak: Double?
}

extension Member {
    private enum Key: String, CodingKey { case id, name, closed, open, hat, sounds, squeak }

    init(from decoder: any Decoder) throws {
        let page = try decoder.container(keyedBy: Key.self)
        self.init(id: try page.decode(String.self, forKey: .id), name: try page.decode(String.self, forKey: .name), closed: try page.decode(String.self, forKey: .closed), open: try page.decode(String.self, forKey: .open), hat: try page.decode(Hat.self, forKey: .hat), sounds: try? page.decodeIfPresent([String: String].self, forKey: .sounds), takesSounds: page.contains(.sounds), squeak: try? page.decodeIfPresent(Double.self, forKey: .squeak))
    }

    func encode(to encoder: any Encoder) throws {
        var page = encoder.container(keyedBy: Key.self)
        try page.encode(id, forKey: .id)
        try page.encode(name, forKey: .name)
        try page.encode(closed, forKey: .closed)
        try page.encode(open, forKey: .open)
        try page.encode(hat, forKey: .hat)
        if takesSounds { try page.encode(sounds, forKey: .sounds) }
        try page.encodeIfPresent(squeak, forKey: .squeak)
    }
}

enum FoodSource: String, Codable, CaseIterable {
    case cooked, takeout, dorm

    var name: String {
        switch self {
        case .cooked: "Cooked"
        case .takeout: "Takeout"
        case .dorm: "Dorm hack"
        }
    }

    var hint: String {
        switch self {
        case .cooked: "You made it · gets the chef's hat badge"
        case .takeout: "Ordered, a snack or the dining hall"
        case .dorm: "Microwave, kettle or mini fridge"
        }
    }
}

enum LineKind: String, Codable { case voice, typed }

protocol Line {
    var who: String { get }
    var kind: LineKind { get }
    var words: String? { get }
    var recording: String? { get }
    var levels: [Double]? { get }
    var at: String? { get }
    var eaten: Int? { get }
    var iAte: Bool? { get }
}

extension Line {
    var said: String { words ?? "said it out loud · 0:" + String(format: "%02d", max(1, (levels?.count ?? 0) / 10)) }
}

struct Comeback: Codable, Identifiable, Line {
    let id, who: String
    let kind: LineKind
    let words, recording: String?
    let levels: [Double]?
    var at: String?
    var eaten: Int?
    var iAte: Bool?
}

struct Review: Codable, Line {
    let who: String
    let kind: LineKind
    let words, recording: String?
    let levels: [Double]?
    var comebacks: [Comeback]?
    var at: String?
    var eaten: Int?
    var iAte: Bool?

    var thread: [any Line] { [self] + (comebacks ?? []) }
}

enum BiteSize: String, Codable, CaseIterable {
    case chomp, devour

    var name: String { rawValue.capitalized }

    var scale: Double {
        switch self {
        case .chomp: 1
        case .devour: 1.45
        }
    }

    init(from decoder: any Decoder) throws {
        self = BiteSize(rawValue: try decoder.singleValueContainer().decode(String.self)) ?? .chomp
    }
}

enum Fare: String, Codable, CaseIterable {
    case food, drink

    init(from decoder: any Decoder) throws { self = Fare(rawValue: try decoder.singleValueContainer().decode(String.self)) ?? .food }

    var name: String { rawValue.capitalized }
    var bite: String { self == .drink ? "sip" : "chomp" }
    var bitten: String { self == .drink ? "sipped" : "chomped" }
    var allGone: String { self == .drink ? "all gone · everyone sipped" : "clean plate · everyone chomped" }
    var own: String { self == .drink ? "That's your own drink. Go drink it!" : "That's your own food. Go eat it!" }

    func name(of size: BiteSize) -> String {
        switch size {
        case .chomp: bite
        case .devour: self == .drink ? "chug" : "devour"
        }
    }
}

struct Story: Codable {
    let kind: LineKind
    let words, recording: String?
    let levels: [Double]?
    var eaten: Int?
    var iAte: Bool?
}

struct Setting: Codable, Identifiable {
    enum Kind: String, Codable, CaseIterable { case receipt, place, photo }
    static let homemade = "homemade"
    let kind: Kind
    var x, y, turn: Double
    var photo, total, from, name, caption: String?
    var id: Kind { kind }
}

@propertyWrapper
struct Lenient<Value: Codable>: Codable {
    private struct Maybe: Codable {
        let value: Value?
        init(from decoder: any Decoder) throws { value = try? Value(from: decoder) }
        func encode(to encoder: any Encoder) throws { try value?.encode(to: encoder) }
    }
    var wrappedValue: [Value]
    init(wrappedValue: [Value]) { self.wrappedValue = wrappedValue }
    init(from decoder: any Decoder) throws { wrappedValue = try [Maybe](from: decoder).compactMap(\.value) }
    func encode(to encoder: any Encoder) throws { try wrappedValue.encode(to: encoder) }
}

extension KeyedDecodingContainer {
    func decode<Value>(_: Lenient<Value>.Type, forKey key: Key) throws -> Lenient<Value> {
        try decodeIfPresent(Lenient<Value>.self, forKey: key) ?? Lenient(wrappedValue: [])
    }
}

struct Heat: Codable, Equatable {
    var group: String?
    var tableFor: [String]
    var size, ate: Int?
    var clean: Bool
    var cleanIn: Double?
}

struct Dish: Codable, Identifiable {
    let id: String
    var who: String
    let name, photo: String
    var at: String
    let source: FoodSource
    var daysAgo: Int
    var bites: [String]
    var biteSizes: [String: BiteSize]?
    let plate: String?
    var stickers: [Sticker]?
    var reviews: [Review]
    var story: Story?
    var serving: Fare?
    var calledAt: String?
    var tableFor: [String]?
    var clean: Bool?
    var cleanIn: Double?
    var races: [Heat]?
    var othersAte: Int?
    @Lenient var setting: [Setting] = []

    var place: String? { setting.first { $0.kind == .place }?.name }
    var homemade: Bool { source == .cooked }
    var tables: [Heat] { races ?? clean.map { [Heat(tableFor: tableFor ?? [], clean: $0, cleanIn: cleanIn)] } ?? [] }
    var fare: Fare { serving ?? .food }
    var isDrink: Bool { fare == .drink }

    func bite(by who: String) -> BiteSize { biteSizes?[who] ?? .chomp }

    var plateStyle: PlateStyle {
        guard isCutout, let style = plate.flatMap(PlateStyle.init), style != .photo else { return isCutout ? .porcelain : .photo }
        return style
    }

    var isCutout: Bool { photo.hasSuffix(".png") }

    private var date: Date? { Clock.read(at) }
    var called: Date? { calledAt.flatMap(Clock.read) }

    var clock: String {
        guard let date, daysAgo <= 0 else { return ago }
        return 0..<60 ~= Date.now.timeIntervalSince(date) ? "just now" : date.formatted(date: .omitted, time: .shortened)
    }

    var ago: String { Clock.ago(at) ?? "" }
}

struct Gold: Codable, Equatable {
    let dish, who, name, photo: String
    let serving: Fare?
    let seconds: Double
}

struct Crew: Codable, Identifiable {
    struct Guest: Codable, Identifiable { let id, name: String, hat: Hat }
    static let most = 8
    let id, name: String
    var gold: Gold?
    let members: [String]
    let waiting: [Guest]

    var isFull: Bool { members.count + waiting.count >= Self.most }
}

struct Feed: Codable {
    let me: String
    let group, code: String?
    let anyFoodFrom: String?
    let cookingOnly: Bool
    var pushOn: Bool
    let members: [Member]
    var dishes: [Dish]
    var links: [String: String]
    var hidden: [String]?
    var version: String?
    var devourLeft: Bool?
    var gold: Gold?
    var username: String?
    var friends: [String]?
    var asksWaiting: Int?
    var more: Bool?
    var groups: [Crew]?

    var isByFriends: Bool { friends != nil }

    static func isSame(_ answer: Data) -> Bool {
        struct Same: Decodable { let same: Bool }
        return (try? JSONDecoder().decode(Same.self, from: answer))?.same == true
    }

    var files: [String] { members.flatMap { [$0.closed, $0.open] } + dishes.flatMap { [$0.photo] + $0.setting.compactMap(\.photo) } }

    var recordings: [String] { dishes.flatMap { $0.reviews.flatMap(\.thread).compactMap(\.recording) + [$0.story?.recording].compactMap { $0 } } + members.flatMap { ($0.sounds ?? [:]).values } }

    var newestFromFriends: Dish? { dishes.first { $0.who != me } }

    private static let crowd = 3

    func isClean(_ dish: Dish) -> Bool {
        if isByFriends || dish.clean != nil { return dish.tables.contains(where: \.clean) }
        let friends = members.map(\.id).filter { $0 != dish.who }
        return friends.count >= Self.crowd && friends.allSatisfy(dish.bites.contains)
    }

    func gold(in heat: Heat) -> Gold? { groups.map { $0.first { $0.id == heat.group }?.gold } ?? gold }
    func isGold(_ dish: Dish) -> Bool { groups?.contains { $0.gold?.dish == dish.id } ?? (gold?.dish == dish.id) }
    func name(of heat: Heat) -> String? { groups.flatMap { $0.count > 1 ? $0.first { $0.id == heat.group }?.name : nil } }

    var ruleWords: String {
        guard let anyFoodFrom, let day = try? Date(anyFoodFrom, strategy: .iso8601.year().month().day()) else { return "Home cooking only for now." }
        var style = Date.FormatStyle.dateTime.month(.wide).day()
        style.timeZone = .gmt
        return "Home cooking only until \(day.formatted(style)). After that, anything you eat counts."
    }
}

enum Clock {
    private static let known = NSCache<NSString, NSDate>()

    static func read(_ at: String) -> Date? {
        if let date = known.object(forKey: at as NSString) { return date as Date }
        guard let date = try? Date(at.replacing(/\.\d+/, with: ""), strategy: .iso8601) else { return nil }
        known.setObject(date as NSDate, forKey: at as NSString)
        return date
    }

    static func ago(_ at: String) -> String? {
        guard let date = read(at) else { return nil }
        let minutes = Int(Date.now.timeIntervalSince(date) / 60)
        if minutes < 1 { return "now" }
        if minutes < 60 { return "\(minutes) min" }
        if minutes < 1440 { return "\(minutes / 60) hr" }
        return minutes < 2880 ? "yesterday" : "\(minutes / 1440) days ago"
    }
}
