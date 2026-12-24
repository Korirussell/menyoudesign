import Foundation

extension Review {
    func mine(_ me: String) -> Comeback? { comebacks?.last.flatMap { $0.who == me ? $0 : nil } }
    func canAnswer(_ me: String) -> Bool { comebacks != nil && (who != me || comebacks?.isEmpty == false) }
    func answering(_ me: String) -> any Line { thread.last { $0.who != me } ?? self }
}

extension AppState {
    static let comebackShortest = 2, comebackLongest = 60

    func comeback(to who: String, on dish: Dish, _ line: [String: Any], _ files: [Upload] = []) -> ReviewDraft {
        ReviewDraft(ask: "comeback", sent: "Comeback sent", body: line.merging(["dish": dish.id, "review": who]) { $1 }, files: files)
    }

    func openComeback(_ dish: Dish, to who: String) {
        hush()
        sheet = .say(dish, to: who, words: "")
    }

    func sendComeback(_ words: String, to who: String, on dish: Dish) {
        hush()
        sheet = nil
        send(comeback(to: who, on: dish, ["kind": "typed", "words": words.trimmingCharacters(in: .whitespacesAndNewlines)]))
    }

    func takeBack(_ comeback: Comeback) {
        busyWith {
            try await self.kitchen.ask("uncomeback", ["comeback": comeback.id])
            try await self.refresh()
            self.sheet = nil
            self.say("Taken off")
        }
    }
}
