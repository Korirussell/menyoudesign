import SwiftUI

struct Chomping {
    enum Phase { case arriving, lunge, bite, chewOpen, chew, leaving }
    let dish, who: String
    let slot: Int
    let size: BiteSize
    var phase = Phase.arriving
}

extension AppState {
    private static let beats: [(Chomping.Phase?, Double)] = [(.lunge, 40), (.bite, 330), (.chewOpen, 520), (.chew, 640), (.chewOpen, 760), (.chew, 880), (.leaving, 1050), (nil, 1400)]

    func chomp(_ dish: Dish, size: BiteSize = .chomp) {
        sizing = nil
        guard let me = feed?.me, chomping == nil else { return }
        if dish.bites.contains(me) { return say("One chomp each · leave some for the others") }
        hush()
        mouthFull = nil
        chomping = Chomping(dish: dish.id, who: me, slot: dish.bites.count, size: size)
        let eating = Task {
            let start = ContinuousClock.now
            for (phase, at) in Self.beats {
                try? await Task.sleep(until: start + .milliseconds(at))
                if phase == .bite {
                    speaker.playOver(Gibberish.crunch())
                    if let i = feed?.dishes.firstIndex(where: { $0.id == dish.id }), feed?.dishes[i].bites.contains(me) == false {
                        feed?.dishes[i].bites.append(me)
                        feed?.dishes[i].biteSizes?[me] = size
                    }
                }
                if let phase { chomping?.phase = phase } else { chomping = nil }
            }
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

struct ChompingHead: View {
    let chomping: Chomping
    let face: Face
    let bite: Bite
    private var headSize: Double { 92 * (0.6 + 0.4 * chomping.size.scale) }
    private static let crumbs = [(-34.0, -26.0, 6.0), (-14, -40, 4), (16, -38, 5), (36, -20, 4), (30, 16, 6), (-32, 14, 4), (4, 34, 5)]
    @State private var fallen = false

    private var away: Bool { chomping.phase == .arriving || chomping.phase == .leaving }
    private var crumbling: Bool { chomping.phase != .arriving && chomping.phase != .lunge }

    var body: some View {
        ZStack {
            ChefHead(face: face, size: headSize, wide: chomping.phase == .arriving || chomping.phase == .chewOpen)
                .rotationEffect(.degrees(bite.side * (away ? 24 : -8)))
                .offset(x: away ? bite.side * 150 : 0, y: (away ? 30 : 0) + headSize * (0.5 - 0.8))
                .animation(.spring(duration: 0.28, bounce: 0.2), value: away)
            ForEach(Self.crumbs.indices, id: \.self) { i in
                let (x, y, size) = Self.crumbs[i]
                Circle().fill(Color(hex: 0xD9A05B)).strokeBorder(Color.pen, lineWidth: 1).frame(width: size, height: size)
                    .offset(x: fallen ? x * 1.5 : 0, y: fallen ? y * 1.2 + 44 : 0)
                    .opacity(crumbling && !fallen ? 1 : 0)
            }
        }
        .position(bite.spot)
        .onChange(of: crumbling) { withAnimation(.easeOut(duration: 0.7)) { fallen = true } }
        .sensoryFeedback(.impact(weight: .heavy), trigger: crumbling)
        .allowsHitTesting(false)
    }
}
