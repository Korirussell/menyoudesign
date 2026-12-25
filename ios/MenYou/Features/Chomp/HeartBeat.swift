import SwiftUI

struct HeartBeat: View {
    static let lasts = 1.1
    private static let gulps = [0.2, 0.4, 0.6], turns = 0.25, falls = 0.32
    private static let pop = [(0.0, 1.0), (0.14, 0.82), (0.36, 1.24), (0.62, 0.95), (0.82, 1)]
    private static let feast = [(0.0, 1.35), (0.16, 0.95), (0.27, 1.24), (0.36, 0.92), (0.47, 1.22), (0.56, 0.9), (0.68, 1.18), (0.86, 1)]
    let isDrink: Bool
    let size: BiteSize
    let done: Double
    let time: Double

    private var isFeast: Bool { size == .devour }
    private var bitesAt: [Double] { isFeast ? Self.gulps : [Self.turns] }
    private var taken: Int { bitesAt.filter { done >= $0 }.count }

    private var cut: Heart.Cut { taken == 0 ? .none : isFeast ? Heart.Cut(rawValue: taken + 1) ?? .devoured : .chomped }

    private var level: Double {
        let drains = isFeast ? Self.gulps.map { ($0, 0.14) } : [(0.15, 0.55)]
        return Heart.full + (size.leaves - Heart.full) * drains.map { Self.ease((done - $0.0) / $0.1) }.reduce(0, +) / Double(drains.count)
    }

    var body: some View {
        Heart(isDrink: isDrink, isEaten: taken > 0, cut: cut, level: level, slosh: sin(done * 30) * 2.4 * (1 - done), time: time)
            .overlay { if !isDrink { GeometryReader { space in ForEach(bitesAt, id: \.self) { crumbs(from: $0, space.size.width / Heart.box.width) } } } }
            .scaleEffect(Self.scale(isFeast ? Self.feast : Self.pop, at: done))
    }

    @ViewBuilder private func crumbs(from bite: Double, _ u: Double) -> some View {
        let t = (done - bite) / Self.falls
        if t > 0, t < 1 {
            ForEach(0..<5) { i in
                let way = Double(i) * 1.3 - 1.8 + bite * 2, side = 2.4 + Double(i % 3)
                RoundedRectangle(cornerRadius: 1.2 * u).fill(Color.tomato).frame(width: side * u, height: side * u).rotationEffect(.degrees(t * 200 + Double(i) * 40))
                    .position(x: (38 + (way * 7 + 6) * t) * u, y: (13 - (10 + Double(i % 2) * 6) * t + 34 * t * t) * u).opacity(min(1, (1 - t) * 3))
            }
        }
    }

    private static func ease(_ t: Double) -> Double {
        let t = min(1, max(0, t))
        return t * t * (3 - 2 * t)
    }

    private static func scale(_ steps: [(Double, Double)], at t: Double) -> Double {
        guard let next = steps.firstIndex(where: { $0.0 > t }) else { return steps.last?.1 ?? 1 }
        let (a, b) = (steps[max(0, next - 1)], steps[next])
        return a.1 + (b.1 - a.1) * ease((t - a.0) / max(0.001, b.0 - a.0))
    }
}
