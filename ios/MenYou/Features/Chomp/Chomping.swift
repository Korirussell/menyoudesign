import SwiftUI

extension AppState {
    private static let biteTakes = Duration.milliseconds(1300), micGlows = Duration.milliseconds(3200)

    private static let devoured = "You used today's Devour"

    func chomp(_ dish: Dish, size wanted: BiteSize = .chomp) {
        guard let me = feed?.me, chomping == nil, let i = feed?.dishes.firstIndex(where: { $0.id == dish.id }) else { return }
        if dish.who == me { return say(dish.fare.own) }
        if feed?.dishes[i].bites.contains(me) == true { return say("One \(dish.fare.bite) each · leave some for the others") }
        if wanted == .devour, feed?.devourLeft == false { say(Self.devoured) }
        let size: BiteSize = feed?.devourLeft == true ? wanted : .chomp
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
                await learn(from: answer, about: dish.id, asked: size)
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
        if size == .devour { feed?.devourLeft = false }
    }

    private func learn(from answer: Data, about dish: String, asked: BiteSize) async {
        struct Bitten: Decodable { let size: BiteSize?; let devourLeft, clean: Bool?; let cleanIn: Double?; let won: [Won]? }
        struct Won: Decodable { let group: String, cleanIn: Double? }
        guard let me = feed?.me, let bitten = try? JSONDecoder().decode(Bitten.self, from: answer), let i = feed?.dishes.firstIndex(where: { $0.id == dish }) else { return }
        if let left = bitten.devourLeft { feed?.devourLeft = left }
        if let size = bitten.size {
            if biting[dish] != nil { biting[dish] = size }
            feed?.dishes[i].biteSizes?[me] = size
        }
        if asked == .devour, bitten.size == .chomp { say(Self.devoured) }
        let won = bitten.won ?? []
        guard bitten.clean == true || !won.isEmpty else { return }
        await refreshQuietly()
        guard let i = feed?.dishes.firstIndex(where: { $0.id == dish }) else { return }
        for win in won {
            guard let k = feed?.dishes[i].races?.firstIndex(where: { $0.group == win.group && !$0.clean }) else { continue }
            feed?.dishes[i].races?[k].clean = true
            feed?.dishes[i].races?[k].cleanIn = win.cleanIn
        }
        guard feed?.dishes[i].races == nil, feed?.dishes[i].clean != true else { return }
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
        if feed?.dishes[i].biteSizes?[me] == .devour { feed?.devourLeft = true }
        feed?.dishes[i].bites.removeAll { $0 == me }
        feed?.dishes[i].biteSizes?[me] = nil
    }
}
