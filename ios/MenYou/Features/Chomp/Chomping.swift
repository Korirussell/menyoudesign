import SwiftUI

extension AppState {
    private static let biteTakes = Duration.milliseconds(1300)

    func chomp(_ dish: Dish, size: BiteSize = .chomp) {
        guard let me = feed?.me, chomping == nil, let i = feed?.dishes.firstIndex(where: { $0.id == dish.id }) else { return }
        if feed?.dishes[i].bites.contains(me) == true { return say("One chomp each · leave some for the others") }
        hush()
        mouthFull = nil
        chomping = dish.id
        feed?.dishes[i].biteSizes?[me] = size
        feed?.dishes[i].bites.append(me)
        let eating = Task {
            try? await Task.sleep(for: Self.biteTakes)
            chomping = nil
            askWithMouthFull(dish)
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

    private func spitOut(_ dish: Dish, by me: String) {
        if mouthFull == dish.id { mouthFull = nil }
        guard let i = feed?.dishes.firstIndex(where: { $0.id == dish.id }) else { return }
        feed?.dishes[i].bites.removeAll { $0 == me }
        feed?.dishes[i].biteSizes?[me] = nil
    }
}
