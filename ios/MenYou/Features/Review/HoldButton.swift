import SwiftUI

struct HoldButton: View {
    @Environment(AppState.self) private var app
    let dish: Dish
    let label: String
    var purpose = Recording.Purpose.review
    @GestureState private var held: CGFloat?

    var body: some View {
        HStack(spacing: 8) {
            Image("icon-mic").resizable().frame(width: 16, height: 16)
            Text(label).font(.inter(15, .medium)).lineLimit(1)
        }
        .foregroundStyle(.paper)
        .frame(maxWidth: .infinity, minHeight: 50)
        .background(Color.ink, in: .capsule)
        .contentShape(.capsule)
        .gesture(
            LongPressGesture(minimumDuration: 0.15).sequenced(before: DragGesture(minimumDistance: 0, coordinateSpace: .global))
                .updating($held) { value, held, _ in
                    if case .second(true, let drag) = value { held = drag?.translation.width ?? 0 }
                }
                .onEnded { _ in app.endHold() }
        )
        .onChange(of: held) { old, now in
            if old == nil, now != nil { app.beginHold(dish, for: purpose) } else if let now { app.slideHold(now) } else { app.lostHold() }
        }
        .onAppear { Ears.warmUp() }
        .sensoryFeedback(.impact, trigger: held != nil)
        .accessibilityElement(children: .combine)
        .accessibilityAddTraits(.isButton)
    }
}
