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
}

extension Line {
    var said: String { words ?? "said it out loud · 0:" + String(format: "%02d", max(1, (levels?.count ?? 0) / 10)) }
}

struct Comeback: Codable, Identifiable, Line {
    let id, who: String
    let kind: LineKind
    let words, recording: String?
    let levels: [Double]?
}

struct Review: Codable, Line {
    let who: String
    let kind: LineKind
    let words, recording: String?
    let levels: [Double]?
    var comebacks: [Comeback]?

    var thread: [any Line] { [self] + (comebacks ?? []) }
}

enum BiteSize: String, Codable, CaseIterable {
    case nibble, chomp, devour

    var name: String { rawValue.capitalized }

    var scale: Double {
        switch self {
        case .nibble: 0.6
        case .chomp: 1
        case .devour: 1.45
        }
    }

    init(from decoder: any Decoder) throws {
        self = BiteSize(rawValue: try decoder.singleValueContainer().decode(String.self)) ?? .chomp
    }
}

struct Dish: Codable, Identifiable {
    let id, who, name, photo, at: String
    let source: FoodSource
    let daysAgo: Int
    var bites: [String]
    var biteSizes: [String: BiteSize]?
    var swatted: [String]?
    let plate: String?
    var stickers: [Sticker]?
    var reviews: [Review]

    func bite(by who: String) -> BiteSize { biteSizes?[who] ?? .chomp }
    var munching: [String] { swatted.map { swatted in bites.filter { !swatted.contains($0) } } ?? [] }

    var plateStyle: PlateStyle {
        guard isCutout, let style = plate.flatMap(PlateStyle.init), style != .photo else { return isCutout ? .porcelain : .photo }
        return style
    }

    var isCutout: Bool { photo.hasSuffix(".png") }

    var ago: String {
        guard let date = try? Date(at.replacing(/\.\d+/, with: ""), strategy: .iso8601) else { return "" }
        let minutes = Int(Date.now.timeIntervalSince(date) / 60)
        if minutes < 1 { return "now" }
        if minutes < 60 { return "\(minutes) min" }
        if minutes < 1440 { return "\(minutes / 60) hr" }
        return minutes < 2880 ? "yesterday" : "\(minutes / 1440) days ago"
    }
}

struct Feed: Codable {
    let me, group, code: String
    let anyFoodFrom: String?
    let cookingOnly, pushOn: Bool
    let members: [Member]
    var dishes: [Dish]
    let links: [String: String]
    var hidden: [String]?
    var version: String?

    static func isSame(_ answer: Data) -> Bool {
        struct Same: Decodable { let same: Bool }
        return (try? JSONDecoder().decode(Same.self, from: answer))?.same == true
    }

    var files: [String] { members.flatMap { [$0.closed, $0.open] } + dishes.map(\.photo) }

    var recordings: [String] { dishes.flatMap { $0.reviews.flatMap(\.thread).compactMap(\.recording) } }

    var newestFromFriends: Dish? { dishes.first { $0.who != me } }

    private static let crowd = 3

    func isClean(_ dish: Dish) -> Bool {
        let friends = members.map(\.id).filter { $0 != dish.who }
        return friends.count >= Self.crowd && friends.allSatisfy(dish.bites.contains)
    }

    var ruleWords: String {
        guard let anyFoodFrom, let day = try? Date(anyFoodFrom, strategy: .iso8601.year().month().day()) else { return "Home cooking only for now." }
        var style = Date.FormatStyle.dateTime.month(.wide).day()
        style.timeZone = .gmt
        return "Home cooking only until \(day.formatted(style)). After that, anything you eat counts."
    }
}
