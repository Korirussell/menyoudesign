import SwiftUI

struct ChompMark: View {
    @Environment(AppState.self) private var app
    let dish: Dish
    let box: StageBox
    @State private var since: Date?
    private static let wakes = 0.15, opens = 0.48

    private var mine: Bool { dish.who == app.feed?.me }
    private var chomped: Bool { dish.bites.contains(app.feed?.me ?? "") }

    private var canDevour: Bool { app.feed?.devourLeft == true }

    private func size(after held: Double) -> BiteSize { held < Self.opens ? .chomp : .devour }

    var body: some View {
        Button { app.chomp(dish, size: size(after: since.map { Date.now.timeIntervalSince($0) } ?? 0)) } label: {
            TimelineView(.animation(paused: since == nil)) { clock in
                let held = since.map { clock.date.timeIntervalSince($0) } ?? 0, growing = canDevour && held >= Self.wakes, grown = growing ? min(1, (held - Self.wakes) / (Self.opens - Self.wakes)) : 0, size = size(after: held)
                BiterView(face: app.face(app.feed?.me ?? ""), grin: app.myGrin, drinks: dish.isDrink, mood: mood(growing ? size == .devour ? .devouring : .held(grown) : .ready), box: box)
                    .frame(width: Biter.size.width, height: Biter.size.height)
                    .overlay(alignment: .top) {
                        if growing, size == .devour {
                            Text(dish.fare.name(of: size)).font(.archivo(15, 700)).foregroundStyle(Color.pen).fixedSize()
                                .padding(.horizontal, 11).padding(.vertical, 3).background(Color.tomato, in: .rect(cornerRadius: 12)).offset(y: -54)
                        }
                    }
                    .sensoryFeedback(.impact(weight: .medium), trigger: size) { _, _ in growing }
            }
            .contentShape(.rect)
        }
        .buttonStyle(Pressed { since = $0 && !mine && !chomped ? .now : nil })
        .task(id: app.face(app.feed?.me ?? "").open) { await app.findMyGrin() }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(mine ? dish.tally(for: app.feed) : (chomped ? dish.fare.bitten : dish.fare.bite).capitalized)
        .accessibilityHint(mine || chomped || !canDevour ? "" : "Hold for today's \(dish.fare.name(of: .devour))")
        .accessibilityAddTraits(.isButton)
        .accessibilityAction { app.chomp(dish, size: .chomp) }
        .accessibilityActions {
            if !mine, !chomped, canDevour { Button(dish.fare.name(of: .devour).capitalized) { app.chomp(dish, size: .devour) } }
        }
    }

    private func mood(_ waiting: Biter.Mood) -> Biter.Mood { mine ? .idle : app.chomping == dish.id ? .away : chomped ? .full : waiting }
}

private struct Pressed: ButtonStyle {
    let tell: (Bool) -> Void
    func makeBody(configuration: Configuration) -> some View { configuration.label.onChange(of: configuration.isPressed) { _, now in tell(now) } }
}
