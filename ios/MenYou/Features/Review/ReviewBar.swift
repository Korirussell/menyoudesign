import SwiftUI

struct ReviewBar: View {
    @Environment(AppState.self) private var app
    let dish: Dish

    var body: some View {
        let me = app.feed?.me ?? ""
        HStack(spacing: 8) {
            Button { app.chomp(dish) } label: {
                HStack(spacing: 8) {
                    Image("icon-chomp").resizable().frame(width: 20, height: 20)
                    Text(dish.bites.contains(me) ? "Bitten" : "Chomp")
                }
            }
            .buttonStyle(.outline).frame(width: 118)
            HoldButton(dish: dish, label: dish.reviews.contains { $0.who == me } ? "Hold to redo" : "Hold to review")
            Button { app.hush(); app.sheet = .type(dish) } label: { Text("Aa").font(.inter(15, .medium)) }
                .buttonStyle(.outline).frame(width: 50).accessibilityLabel("Type a review")
        }
    }
}

private struct HoldButton: View {
    @Environment(AppState.self) private var app
    let dish: Dish
    let label: String
    @GestureState private var held: CGFloat?

    var body: some View {
        HStack(spacing: 8) {
            Image("icon-mic").resizable().frame(width: 16, height: 16)
            Text(label).font(.inter(15, .medium))
        }
        .foregroundStyle(.white)
        .frame(maxWidth: .infinity, minHeight: 50)
        .background(Color.ink, in: .capsule)
        .contentShape(.capsule)
        .gesture(
            LongPressGesture(minimumDuration: 0.15).sequenced(before: DragGesture(minimumDistance: 0, coordinateSpace: .global))
                .updating($held) { value, held, _ in
                    if case .second(true, let drag) = value { held = drag?.translation.width ?? 0 }
                }
        )
        .onChange(of: held) { old, now in
            if old == nil, now != nil { app.beginHold(dish) } else if let now { app.slideHold(now) } else { app.endHold() }
        }
        .sensoryFeedback(.impact, trigger: held != nil)
        .accessibilityElement(children: .combine)
        .accessibilityAddTraits(.isButton)
    }
}
