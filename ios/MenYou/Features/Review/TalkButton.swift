import SwiftUI

struct TalkButton: View {
    @Environment(AppState.self) private var app
    let dish: Dish?
    let purpose: Recording.Purpose
    @GestureState private var held: CGFloat?
    @State private var talked = false
    private static let size = 44.0

    var body: some View {
        let live = app.recording != nil
        Icon.mic.frame(width: 22, height: 22)
            .foregroundStyle(live ? .white : Color.ink)
            .frame(width: Self.size, height: Self.size)
            .background { Circle().fill(live ? Color.tomato : .ink.opacity(0.07)).background { Circle().fill(Color.tomato.opacity(live ? 0.28 : 0)).padding(live ? -16 * app.mouth.loud : 0) } }
            .contentShape(.circle)
            .gesture(
                LongPressGesture(minimumDuration: 0.15).sequenced(before: DragGesture(minimumDistance: 0, coordinateSpace: .global))
                    .updating($held) { value, held, _ in
                        if case .second(true, let drag) = value { held = drag?.translation.width ?? 0 }
                    }
                    .onEnded { _ in app.endHold() }
            )
            .onChange(of: held) { old, now in
                if old == nil, now != nil { talked = true; app.beginHold(dish, for: purpose) } else if let now { app.slideHold(now) } else { app.lostHold() }
            }
            .simultaneousGesture(TapGesture().onEnded { if !talked { app.say("Hold the mic to use your real voice") }; talked = false })
            .onAppear { Ears.warmUp() }
            .sensoryFeedback(.impact, trigger: held != nil)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("Hold to talk")
            .accessibilityAddTraits(.isButton)
    }
}
