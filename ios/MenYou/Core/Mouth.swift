import SwiftUI

enum Reaction: CaseIterable {
    case steam, hat, smoke, kiss
    static let lasts = 1700.0

    private var trigger: Regex<Substring> {
        switch self {
        case .steam: /\b(?:spicy|spice|chili)\b/
        case .hat: /\b10\/10\b|\bten out of ten\b/
        case .smoke: /\b(?:burnt|burned)\b/
        case .kiss: /\bchef'?s kiss\b/
        }
    }

    static func found(in words: String) -> [(reaction: Reaction, at: Double)] {
        let text = words.lowercased().replacing("’", with: "'")
        return allCases.compactMap { reaction in
            text.firstMatch(of: reaction.trigger).map { (reaction, Double(text.distance(from: text.startIndex, to: $0.range.lowerBound)) / Double(text.count)) }
        }
    }
}

@Observable @MainActor
final class Mouth {
    nonisolated static let quiet = 0.12
    nonisolated static let levelMs = 100.0

    private(set) var open = false
    private(set) var loud = 0.0
    private(set) var side = 1.0
    private(set) var shouting = false
    private(set) var hops = 0
    private(set) var reaction: Reaction?
    @ObservationIgnored private var talking: Task<Void, Never>?

    func say(_ beats: [Beat], reactions: [(reaction: Reaction, at: Double)] = [], ms: Double = 0) {
        shut()
        var moves: [(at: Double, do: () -> Void)] = beats.flatMap { beat in
            [(beat.at + 50, { self.move(beat.loud, shout: beat.shout, hop: beat.hop) }), (beat.at + 50 + beat.length * 0.8, { self.move(0) })]
        }
        for (reaction, at) in reactions {
            moves.append((at * ms, { self.reaction = reaction }))
            moves.append((at * ms + Reaction.lasts, { self.reaction = nil }))
        }
        moves.sort { $0.at < $1.at }
        let start = ContinuousClock.now
        talking = Task {
            for move in moves {
                try? await Task.sleep(until: start + .milliseconds(move.at))
                if Task.isCancelled { return }
                move.do()
            }
        }
    }

    func say(levels: [Double]) {
        say(levels.enumerated().map { Beat(at: Double($0.offset) * Self.levelMs, length: Self.levelMs * 1.2, loud: $0.element > Self.quiet ? $0.element : 0) })
    }

    func follow(_ level: Double) { move(level > Self.quiet ? level : 0) }

    func shut() {
        talking?.cancel()
        move(0)
        reaction = nil
    }

    private func move(_ loud: Double, shout: Bool = false, hop: Bool = false) {
        self.loud = loud
        open = loud > 0
        shouting = shout
        if loud > 0 { side = -side }
        if hop { hops += 1 }
    }
}
