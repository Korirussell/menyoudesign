import SwiftUI

@Observable @MainActor
final class Mouth {
    nonisolated static let quiet = 0.12
    nonisolated static let levelMs = 100.0

    private(set) var open = false
    private(set) var loud = 0.0
    private(set) var side = 1.0
    private(set) var shouting = false
    private(set) var hops = 0
    @ObservationIgnored private var talking: Task<Void, Never>?

    func say(_ beats: [Beat]) {
        shut()
        var moves: [(at: Double, do: () -> Void)] = beats.flatMap { beat in
            [(beat.at + 50, { self.move(beat.loud, shout: beat.shout, hop: beat.hop) }), (beat.at + 50 + beat.length * 0.8, { self.move(0) })]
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
    }

    private func move(_ loud: Double, shout: Bool = false, hop: Bool = false) {
        self.loud = loud
        open = loud > 0
        shouting = shout
        if loud > 0 { side = -side }
        if hop { hops += 1 }
    }
}
