import SwiftUI

extension AppState {
    func swat(_ who: String, off dish: Dish) {
        guard let i = feed?.dishes.firstIndex(where: { $0.id == dish.id }), feed?.dishes[i].swatted?.contains(who) == false else { return }
        withAnimation(.easeIn(duration: 0.45)) { feed?.dishes[i].swatted?.append(who) }
        swats += 1
        say("Swatted \(name(of: who)) · the chomp still counts")
        Task {
            do { try await kitchen.ask("swat", ["dish": dish.id, "who": who]) } catch {
                say(error.localizedDescription)
                await refreshQuietly()
            }
        }
    }
}

struct Munchers: View {
    @Environment(AppState.self) private var app
    let dish: Dish
    let hidden: [String]
    let bite: (String) -> Bite
    private static let most = 4, size = 62.0

    var body: some View {
        ZStack {
            ForEach(dish.munching.filter { !hidden.contains($0) }.prefix(Self.most), id: \.self) { who in
                let bite = bite(who)
                Button { app.swat(who, off: dish) } label: { Muncher(face: app.face(who), size: Self.size) }
                    .accessibilityLabel("Swat \(app.name(of: who)) off your plate")
                    .rotationEffect(.degrees(bite.side * 8))
                    .position(x: bite.spot.x + bite.side * 14, y: bite.spot.y - Self.size * 0.2)
                    .transition(.asymmetric(insertion: .opacity, removal: .modifier(active: Flung(side: bite.side, far: 1), identity: Flung(side: bite.side, far: 0))))
            }
        }
        .sensoryFeedback(.impact(weight: .heavy), trigger: app.swats)
    }
}

private struct Muncher: View {
    let face: Face
    let size: Double
    @Environment(\.accessibilityReduceMotion) private var still

    var body: some View {
        TimelineView(.animation(minimumInterval: 0.22, paused: still)) { clock in
            ChefHead(face: face, size: size, wide: Int(clock.date.timeIntervalSinceReferenceDate / 0.22) % 2 == 0)
        }
        .contentShape(.rect)
    }
}

private struct Flung: ViewModifier {
    let side, far: Double
    @Environment(\.accessibilityReduceMotion) private var still

    func body(content: Content) -> some View {
        let fling = still ? 0 : far
        content.rotationEffect(.degrees(side * 420 * fling)).offset(x: side * 260 * fling, y: -90 * fling).opacity(still ? 1 - far : 1)
    }
}
