import Foundation

extension Dish {
    var lines: [any Line] { reviews.flatMap(\.thread) }

    var newest: (any Line)? {
        lines.enumerated().max { ($0.element.at ?? "", $0.offset) < ($1.element.at ?? "", $1.offset) }?.element ?? story.map { Spoken(who: who, story: $0) }
    }

    mutating func eat(_ thing: Thing, count: Int, iAte: Bool) {
        switch thing {
        case .story:
            story?.eaten = count
            story?.iAte = iAte
        case .review(_, let who):
            guard let i = reviews.firstIndex(where: { $0.who == who }) else { return }
            (reviews[i].eaten, reviews[i].iAte) = (count, iAte)
        case .comeback(_, let comeback):
            for i in reviews.indices {
                guard let k = reviews[i].comebacks?.firstIndex(where: { $0.id == comeback.id }) else { continue }
                reviews[i].comebacks?[k].eaten = count
                reviews[i].comebacks?[k].iAte = iAte
            }
        case .dish, .photo: break
        }
    }

    func line(_ thing: Thing) -> (any Line)? {
        switch thing {
        case .story: story.map { Spoken(who: who, story: $0) }
        case .review(_, let who): reviews.first { $0.who == who }
        case .comeback(_, let comeback): lines.first { ($0 as? Comeback)?.id == comeback.id }
        case .dish, .photo: nil
        }
    }
}

struct Nibble {
    let thing: Thing
    let on: Bool
}

extension AppState {
    func eat(_ thing: Thing, _ on: Bool) {
        guard nibbling[thing.key] == nil else { return }
        if on { speaker.effect(Effects.pop) }
        nibbling[thing.key] = Nibble(thing: thing, on: on)
        putNibbles()
        Task {
            var body = thing.ask
            body["on"] = on
            do {
                let answer = try await kitchen.ask("eat", body)
                struct Eaten: Decodable { let eaten: Int, iAte: Bool }
                if let now = try? JSONDecoder().decode(Eaten.self, from: answer) { change(thing, to: now.eaten, now.iAte) }
                await refreshQuietly()
                nibbling[thing.key] = nil
            } catch {
                nibbling[thing.key] = nil
                if let line = feed?.dishes.first(where: { $0.id == thing.dish.id })?.line(thing), line.iAte == on { change(thing, to: max(0, (line.eaten ?? 0) + (on ? -1 : 1)), !on) }
                say(error.localizedDescription)
                await refreshQuietly()
            }
        }
    }

    func putNibbles() {
        for nibble in nibbling.values {
            guard let line = feed?.dishes.first(where: { $0.id == nibble.thing.dish.id })?.line(nibble.thing), let count = line.eaten, line.iAte != nibble.on else { continue }
            change(nibble.thing, to: max(0, count + (nibble.on ? 1 : -1)), nibble.on)
        }
    }

    private func change(_ thing: Thing, to count: Int, _ iAte: Bool) {
        guard let i = feed?.dishes.firstIndex(where: { $0.id == thing.dish.id }) else { return }
        feed?.dishes[i].eat(thing, count: count, iAte: iAte)
    }

    func hear(_ line: any Line, as thing: Thing) {
        if playing?.words == thing.key { return hush() }
        hush()
        playing = Playing(dish: thing.dish.id, who: line.who, words: thing.key)
        playTask = Task {
            do {
                let speech = try await speech(for: line)
                try Task.checkCancellation()
                _ = await speaker.begin(speech.sound, evenOnSilent: true)
                mouth.say(speech.beats)
                if line.who != feed?.me { heardSomeone() }
                try await Task.sleep(for: .milliseconds(speech.ms))
                hush()
            } catch {
                guard !Task.isCancelled else { return }
                hush()
                say("Couldn't play that one. Try again")
            }
        }
    }
}
