import SwiftUI
import WidgetKit

extension AppState {
    func widgetIsPlaced() async -> Bool {
        #if DEBUG
        if kitchen is SampleKitchen { return false }
        #endif
        return await withCheckedContinuation { answer in
            WidgetCenter.shared.getCurrentConfigurations { answer.resume(returning: (try? $0.get().isEmpty) == false) }
        }
    }
}

struct AddWidgetSheet: View {
    @Environment(AppState.self) private var app
    @State private var opened = Date.now
    private static let stepSeconds = 3.0

    private static var steps: [String] {
        ["Hold an empty spot until the apps wiggle", MiniHome.hasEditMenu ? "Tap Edit, then Add Widget" : "Tap + in the corner", "Search MenYou and tap Add"]
    }

    var body: some View {
        let friends = app.feed?.newestFromFriends
        VStack(spacing: 0) {
            TimelineView(.periodic(from: opened, by: Self.stepSeconds)) { clock in
                let step = Int((clock.date.timeIntervalSince(opened) / Self.stepSeconds).rounded()) % Self.steps.count
                VStack(spacing: 0) {
                    MiniHome(step: step, dish: friends)
                    Text(friends == nil ? "When a friend posts, it lands on your home screen" : "Friends' food, right on your home screen").font(.inter(20, .medium)).padding(.top, 18)
                    Text("New dishes and chomps show up there without opening the app.").font(.inter(13)).foregroundStyle(Color.quiet).lineSpacing(4).padding(.top, 6).padding(.bottom, 8)
                    ForEach(Self.steps.indices, id: \.self) { i in
                        HStack(spacing: 12) {
                            Text("\(i + 1)").font(.inter(12)).frame(width: 24, height: 24).overlay { Circle().strokeBorder(lineWidth: 1.2) }
                            Text(Self.steps[i]).font(.inter(13.5))
                            Spacer(minLength: 0)
                        }
                        .foregroundStyle(i == step ? Color.ink : Color.pale)
                        .padding(.vertical, 7).padding(.horizontal, 4)
                        .accessibilityElement(children: .combine)
                    }
                }
                .animation(.easeInOut(duration: 0.35), value: step)
            }
            Button("Go do it") {
                app.sheet = nil
                app.say("Swipe up to your home screen and hold an empty spot")
            }
            .buttonStyle(.ink).padding(.top, 14)
            Button("Not now") { app.sheet = nil }.buttonStyle(.quiet).padding(.top, 10)
        }
        .multilineTextAlignment(.center)
    }
}
