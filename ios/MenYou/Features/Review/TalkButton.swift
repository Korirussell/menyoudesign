import SwiftUI

struct TalkButton: View {
    @Environment(AppState.self) private var app
    let dish: Dish?
    let purpose: Recording.Purpose
    @GestureState private var held: CGFloat?

    var body: some View {
        let live = app.recording != nil
        Icon.mic.frame(width: 32, height: 32)
            .foregroundStyle(live ? .white : .paper)
            .frame(width: 76, height: 76)
            .background { Circle().fill(live ? Color.tomato : .ink).background { Circle().fill(Color.tomato.opacity(0.28)).padding(live ? -16 * app.mouth.loud : 0) } }
            .contentShape(.circle)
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
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("Hold to talk")
            .accessibilityAddTraits(.isButton)
    }
}
