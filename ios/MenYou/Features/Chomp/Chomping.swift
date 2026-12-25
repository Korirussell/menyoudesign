import SwiftUI

extension AppState {
    private static let biteTakes = Duration.milliseconds(1300), micGlows = Duration.milliseconds(3200)

    func chomp(_ dish: Dish, size: BiteSize = .chomp) {
        guard let me = feed?.me, chomping == nil, let i = feed?.dishes.firstIndex(where: { $0.id == dish.id }) else { return }
        if dish.who == me { return say(dish.fare.own) }
        if feed?.dishes[i].bites.contains(me) == true { return say("One \(dish.fare.bite) each · leave some for the others") }
        hush()
        mouthFull = nil
        chomping = dish.id
        biting[dish.id] = size
        putBite(size, on: dish.id)
        let eating = Task {
            try? await Task.sleep(for: Self.biteTakes)
            chomping = nil
        }
        Task {
            await eating.value
            await glowMic(for: dish)
        }
        Task {
            do {
                let answer = try await kitchen.ask("bite", ["dish": dish.id, "size": size.rawValue])
                biting[dish.id] = nil
                learn(from: answer, about: dish.id)
                updateWidget()
                tookPart()
            } catch {
                biting[dish.id] = nil
                await eating.value
                spitOut(dish, by: me)
                say(error.localizedDescription)
                await refreshQuietly()
            }
        }
    }

    func putBite(_ size: BiteSize, on dish: String) {
        guard let me = feed?.me, let i = feed?.dishes.firstIndex(where: { $0.id == dish }), feed?.dishes[i].bites.contains(me) == false else { return }
        feed?.dishes[i].biteSizes?[me] = size
        feed?.dishes[i].bites.append(me)
    }

    private func learn(from answer: Data, about dish: String) {
        struct Bitten: Decodable { let size: BiteSize?; let clean: Bool?; let cleanIn: Double? }
        guard let bitten = try? JSONDecoder().decode(Bitten.self, from: answer), bitten.clean == true, let i = feed?.dishes.firstIndex(where: { $0.id == dish }) else { return }
        feed?.dishes[i].clean = true
        feed?.dishes[i].cleanIn = bitten.cleanIn
    }

    private func glowMic(for dish: Dish) async {
        guard let now = feed?.dishes.first(where: { $0.id == dish.id }), let me = feed?.me, now.bites.contains(me), outgoing?.dish.id != dish.id, !now.reviews.contains(where: { $0.thread.contains { $0.who == me } }) else { return }
        mouthFull = dish.id
        try? await Task.sleep(for: Self.micGlows)
        if mouthFull == dish.id { mouthFull = nil }
    }

    private func spitOut(_ dish: Dish, by me: String) {
        if mouthFull == dish.id { mouthFull = nil }
        guard let i = feed?.dishes.firstIndex(where: { $0.id == dish.id }) else { return }
        feed?.dishes[i].bites.removeAll { $0 == me }
        feed?.dishes[i].biteSizes?[me] = nil
    }
}
