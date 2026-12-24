import SwiftUI

extension AppState {
    private static let biteTakes = Duration.milliseconds(1300), micGlows = Duration.milliseconds(3200)

    func chomp(_ dish: Dish, size: BiteSize = .chomp) {
        guard let me = feed?.me, chomping == nil, let i = feed?.dishes.firstIndex(where: { $0.id == dish.id }) else { return }
        if dish.who == me { return say("That's your own food. Go eat it!") }
        if feed?.dishes[i].bites.contains(me) == true { return say("One chomp each · leave some for the others") }
        hush()
        mouthFull = nil
        chomping = dish.id
        feed?.dishes[i].biteSizes?[me] = size
        feed?.dishes[i].bites.append(me)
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
                try await kitchen.ask("bite", ["dish": dish.id, "size": size.rawValue])
                updateWidget()
                tookPart()
            } catch {
                await eating.value
                spitOut(dish, by: me)
                say(error.localizedDescription)
                await refreshQuietly()
            }
        }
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
