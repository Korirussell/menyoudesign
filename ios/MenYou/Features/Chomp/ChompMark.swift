import SwiftUI

struct ChompMark: View {
    @Environment(AppState.self) private var app
    @Environment(\.accessibilityReduceMotion) private var still
    let dish: Dish
    @State private var since: Date?
    @State private var began: Date?
    private static let wakes = 0.15, opens = 0.48, most = 0.6, side = 30.0, tap = 44.0, shakes = 5.0

    private var mine: Bool { dish.who == app.feed?.me }
    private var chomped: Bool { dish.bites.contains(app.feed?.me ?? "") }

    private var taken: BiteSize? { chomped ? dish.bite(by: app.feed?.me ?? "") : nil }
    private var ripples: Bool { dish.isDrink && !chomped && !still && app.front == dish.id }

    private var canDevour: Bool { app.feed?.devourLeft == true }

    private func size(after held: Double) -> BiteSize { held < Self.opens ? .chomp : .devour }

    var body: some View {
        Button { app.chomp(dish, size: size(after: since.map { Date.now.timeIntervalSince($0) } ?? 0)) } label: {
            TimelineView(.animation(paused: since == nil && began == nil && !ripples)) { clock in
                let held = since.map { clock.date.timeIntervalSince($0) } ?? 0, growing = canDevour && !chomped && held >= Self.wakes, grown = growing ? min(1, (held - Self.wakes) / (Self.opens - Self.wakes)) * Self.most : 0, size = size(after: held)
                mark(at: clock.date)
                    .transaction { $0.animation = nil }
                    .frame(width: Self.side, height: Self.side).scaleEffect(1 + grown)
                    .rotationEffect(.degrees(growing && !still ? sin(held * 48) * Self.shakes * grown / Self.most : 0))
                    .frame(width: Self.tap, height: Self.tap)
                    .overlay(alignment: .topLeading) {
                        if growing, size == .devour {
                            Text(dish.fare.name(of: size)).font(.archivo(15, 700)).foregroundStyle(Color.pen).fixedSize()
                                .padding(.horizontal, 11).padding(.vertical, 3).background(Color.tomato, in: .rect(cornerRadius: 12)).offset(y: -22 - Self.side * grown / 2)
                        }
                    }
                    .sensoryFeedback(.impact(weight: .medium), trigger: size) { _, _ in growing }
            }
            .contentShape(.rect)
        }
        .buttonStyle(Pressed { since = $0 && !mine && !chomped ? .now : nil })
        .opacity(mine ? 0.35 : 1)
        .task(id: chomped) { await beat() }
        .onChange(of: chomped) { _, now in began = now && !still ? .now : nil }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(mine ? dish.tally(for: app.feed) : (chomped ? dish.fare.bitten : dish.fare.bite).capitalized)
        .accessibilityHint(mine || chomped || !canDevour ? "" : "Hold for today's \(dish.fare.name(of: .devour))")
        .accessibilityAddTraits(.isButton)
        .accessibilityAction { app.chomp(dish, size: .chomp) }
        .accessibilityActions {
            if !mine, !chomped, canDevour { Button(dish.fare.name(of: .devour).capitalized) { app.chomp(dish, size: .devour) } }
        }
    }

    @ViewBuilder private func mark(at now: Date) -> some View {
        let time = now.timeIntervalSinceReferenceDate.truncatingRemainder(dividingBy: 1000)
        if let taken, !still, began != nil || app.chomping == dish.id {
            HeartBeat(isDrink: dish.isDrink, size: taken, done: min(1, now.timeIntervalSince(began ?? now) / HeartBeat.lasts), time: time)
        } else if ripples {
            Heart(isDrink: true, time: time)
        } else {
            Heart.of(dish, taken: taken)
        }
    }

    private func beat() async {
        guard chomped else { return }
        try? await Task.sleep(for: .seconds(HeartBeat.lasts))
        while app.chomping == dish.id, !Task.isCancelled { try? await Task.sleep(for: .milliseconds(50)) }
        began = nil
    }
}

private struct Pressed: ButtonStyle {
    let tell: (Bool) -> Void
    func makeBody(configuration: Configuration) -> some View { configuration.label.onChange(of: configuration.isPressed) { _, now in tell(now) } }
}
