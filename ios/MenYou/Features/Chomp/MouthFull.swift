import SwiftUI

extension AppState {
    static let afterAllowing = 8.0, afterSlipping = 3.0
    private var mouthFullFor: Double {
        #if DEBUG
        if kitchen is SampleKitchen { return 8 }
        #endif
        return 3
    }

    func askWithMouthFull(_ dish: Dish) {
        guard let me = feed?.me, outgoing?.dish.id != dish.id, !dish.reviews.contains(where: { $0.who == me }) else { return }
        mouthFull = dish.id
        mouthFullUntil = .now + mouthFullFor
        Task {
            while mouthFull == dish.id, mouthFullUntil > .now || recording != nil || busy { try? await Task.sleep(for: .milliseconds(200)) }
            if mouthFull == dish.id { mouthFull = nil }
        }
    }

    func keepMouthFull(_ seconds: Double) { mouthFullUntil = max(mouthFullUntil, .now + seconds) }
}

struct MouthFull: View {
    @Environment(AppState.self) private var app
    let dish: Dish
    @State private var turn = Int.random(in: 0..<100)

    private var line: String { StarterLines.lines(for: dish, turn: turn)[turn % StarterLines.Mood.allCases.count].text }

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text("talk with your mouth full").font(.hand(24))
            Button { app.openReview(dish, with: line) } label: { Bubble(text: line) }.accessibilityLabel("Say: \(line)")
            HStack(spacing: 8) {
                HoldButton(dish: dish, label: "Hold to talk")
                Button { app.openReview(dish) } label: { Text("Aa") }.buttonStyle(.outline).frame(width: 60).accessibilityLabel("Type a review")
            }
        }
        .padding(14).frame(maxWidth: .infinity, alignment: .leading).background(Color.card, in: .rect(cornerRadius: 14))
        .transition(.move(edge: .bottom).combined(with: .opacity))
    }
}
