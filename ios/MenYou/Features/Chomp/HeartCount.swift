import SwiftUI

struct HeartCount: View {
    @Environment(AppState.self) private var app
    let dish: Dish
    private static let side = 17.0

    private var taken: BiteSize? { app.feed.flatMap { dish.bites.contains($0.me) ? dish.bite(by: $0.me) : nil } }

    var body: some View {
        HStack(alignment: .top, spacing: 5) {
            Heart.of(dish, taken: taken).frame(width: Self.side, height: Self.side).offset(y: 1)
            Text(count(short: true)).font(.archivo(15)).opacity(0.85)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(count(short: false))
        .accessibilityAddTraits(.isStaticText)
    }

    private func count(short: Bool) -> String { dish.tally(for: app.feed, short: short) { app.room.hasHeard(dish.cleanLine(of: $0)) } }
}
