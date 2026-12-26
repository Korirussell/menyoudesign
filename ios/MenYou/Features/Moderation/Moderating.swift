import Foundation

enum Thing {
    case dish(Dish), review(Dish, by: String), comeback(Dish, Comeback), photo(Dish), story(Dish)

    var kind: String {
        switch self {
        case .dish: "dish"
        case .review: "review"
        case .comeback: "comeback"
        case .photo: "photo"
        case .story: "story"
        }
    }

    var name: String { kind == "comeback" ? "reply" : kind }

    var dish: Dish {
        switch self {
        case .dish(let dish), .review(let dish, _), .comeback(let dish, _), .photo(let dish), .story(let dish): dish
        }
    }

    var key: String {
        switch self {
        case .dish, .photo, .story: "\(kind):\(dish.id)"
        case .review(let dish, let who): "review:\(dish.id):\(who)"
        case .comeback(_, let comeback): "comeback:\(comeback.id)"
        }
    }

    var maker: String {
        switch self {
        case .dish(let dish), .photo(let dish), .story(let dish): dish.who
        case .review(_, let who): who
        case .comeback(_, let comeback): comeback.who
        }
    }

    var ask: [String: Any] {
        switch self {
        case .dish(let dish), .photo(let dish), .story(let dish): ["about": kind, "dish": dish.id]
        case .review(let dish, let who): ["about": kind, "dish": dish.id, "who": who]
        case .comeback(let dish, let comeback): ["about": kind, "dish": dish.id, "comeback": comeback.id]
        }
    }
}

extension AppState {
    func report(_ thing: Thing) {
        busyWith {
            do { try await self.kitchen.ask("report", thing.ask) } catch let error as Refused where error.reason == "unknown_ask" {
                guard case .dish(let dish) = thing else { throw error }
                try await self.kitchen.ask("note", ["kind": "reported", "dish": dish.id])
            }
            await self.refreshQuietly()
            if case .photo = thing { self.say("Asked · it's hidden for you now") } else { self.say("Reported and hidden · Kori will look") }
        }
    }

    func hide(_ thing: Thing) {
        busyWith {
            try await self.kitchen.ask("hide", thing.ask)
            await self.refreshQuietly()
            self.say("Hidden · nobody is told")
        }
    }

    func report(chef who: String) {
        busyWith {
            try await self.kitchen.ask("report", ["about": "chef", "who": who])
            self.say("Reported · you can hide \(self.name(of: who)) too")
        }
    }

    func hide(chef who: String) {
        let name = name(of: who)
        busyWith {
            try await self.kitchen.ask("hide", ["about": "chef", "who": who])
            await self.refreshQuietly()
            self.say("\(name) is hidden · bring them back in You")
        }
    }

    func bringBack(chef who: String) {
        let name = name(of: who)
        busyWith {
            try await self.kitchen.ask("unhide", ["who": who])
            await self.refreshQuietly()
            self.say("\(name) is back")
        }
    }

    func delete(_ thing: Thing) {
        busyWith {
            switch thing {
            case .dish(let dish): try await self.kitchen.ask("unpost", ["dish": dish.id])
            case .review(let dish, _): try await self.kitchen.ask("unreview", ["dish": dish.id])
            case .comeback(_, let comeback): try await self.kitchen.ask("uncomeback", ["comeback": comeback.id])
            case .photo(let dish): try await self.kitchen.ask("untape", ["dish": dish.id])
            case .story: return
            }
            await self.refreshQuietly()
            switch thing {
            case .review: self.say("Taken back")
            case .photo: self.say("It's off the table")
            default: self.say("\(thing.name.capitalized) deleted")
            }
        }
    }
}
