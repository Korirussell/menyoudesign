import Foundation

enum StarterLines {
    enum Mood: String, CaseIterable {
        case hype, roast, say

        var name: String {
            switch self {
            case .hype: "Hype it"
            case .roast: "Roast it"
            case .say: "Just say it"
            }
        }
    }

    private static let foods: [String: [String: [String]]] = {
        let file = Bundle.main.url(forResource: "starter-lines", withExtension: "json")!
        return try! JSONDecoder().decode([String: [String: [String]]].self, from: Data(contentsOf: file))
    }()

    static func lines(for dish: Dish, turn: Int = 0) -> [(mood: Mood, text: String)] {
        let own = food(in: dish.name).flatMap { foods[$0] } ?? [:], seed = Int(GibberishVoice.count(dish.id) % 1000) + turn
        return Mood.allCases.map { mood in
            let fitting = own[mood.rawValue] ?? [], all = fitting + foods["any"]![mood.rawValue]!
            return (mood, all[(turn < fitting.count ? turn : seed) % all.count])
        }
    }

    private static func food(in name: String) -> String? {
        let name = name.lowercased()
        return foods.keys.sorted().first { food in
            let single = food.hasSuffix("s") ? String(food.dropLast()) : food
            return food != "any" && name.contains(single)
        }
    }
}
