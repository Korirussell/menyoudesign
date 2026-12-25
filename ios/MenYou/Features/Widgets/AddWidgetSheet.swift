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
                    SheetTitle(words: friends == nil ? "When a friend posts, it lands on your home screen" : "Friends' food, right on your home screen").padding(.top, 20)
                    Text("New dishes and chomps show up there without opening the app.").font(.archivo(16)).foregroundStyle(Color.soft).lineSpacing(3).fixedSize(horizontal: false, vertical: true).frame(maxWidth: .infinity, alignment: .leading).padding(.top, 8).padding(.bottom, 12)
                    ForEach(Self.steps.indices, id: \.self) { i in
                        HStack(spacing: 12) {
                            Text("\(i + 1)").font(.archivo(14, 800)).foregroundStyle(i == step ? .white : Color.ink).frame(width: 30, height: 30).background(i == step ? Color.tomato : .ink.opacity(0.08), in: .circle)
                            Text(Self.steps[i]).font(.archivo(16, i == step ? 700 : 500))
                            Spacer(minLength: 0)
                        }
                        .foregroundStyle(i == step ? Color.ink : Color.quiet)
                        .padding(.vertical, 6)
                        .accessibilityElement(children: .combine)
                    }
                }
                .animation(.easeInOut(duration: 0.35), value: step)
            }
            Button("Go do it") {
                app.sheet = nil
                app.say("Swipe up to your home screen and hold an empty spot")
            }
            .buttonStyle(.main).padding(.top, 14)
            Button("Not now") { app.sheet = nil }.buttonStyle(.clear).padding(.top, 10)
        }
    }
}
