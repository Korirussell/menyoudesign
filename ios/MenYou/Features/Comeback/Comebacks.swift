import Foundation

extension Review {
    func mine(_ me: String) -> Comeback? { comebacks?.last.flatMap { $0.who == me ? $0 : nil } }
    func canAnswer(_ me: String) -> Bool { comebacks != nil && (who != me || comebacks?.isEmpty == false) }
    func answering(_ me: String) -> any Line { thread.last { $0.who != me } ?? self }
}

extension AppState {
    static let comebackShortest = 2, comebackLongest = 60

    func comeback(to who: String, on dish: Dish, _ line: [String: Any], _ files: [Upload] = []) -> ReviewDraft {
        ReviewDraft(ask: "comeback", sent: "Reply sent", body: line.merging(["dish": dish.id, "review": who]) { $1 }, files: files)
    }

    func sendComeback(_ words: String, to who: String, on dish: Dish) {
        hush()
        send(comeback(to: who, on: dish, ["kind": "typed", "words": words.trimmingCharacters(in: .whitespacesAndNewlines)]))
    }
}
