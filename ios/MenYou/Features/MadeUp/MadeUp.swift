import SwiftUI

extension View {
    func madeUpTag() -> some View {
        #if DEBUG
        modifier(MadeUpTag())
        #else
        self
        #endif
    }
}

#if DEBUG
extension AppState {
    func tryMadeUp() {
        change {
            let face = self.me.map { MadeUpKitchen.Chef(name: $0.name, hat: $0.hat, closed: self.pantry.images[$0.closed]?.pngData(), open: self.pantry.images[$0.open]?.pngData()) }
            ChefKey.isMadeUp = true
            if ChefKey.saved == nil, let face {
                MadeUpKitchen.greet(face)
                ChefKey.saved = SampleKitchen.key
            }
        }
    }

    func leaveMadeUp() {
        change {
            MadeUpNotes.forget()
            ChefKey.isMadeUp = false
        }
    }

    private func change(_ flip: () -> Void) {
        if let busyDoing { return say(busyDoing) }
        guard outgoing == nil, drafts.isEmpty else { return say("Let your review finish sending first") }
        [watching, nudging, weekTask, cardTask].forEach { $0?.cancel() }
        hush()
        room.tilt.sense(false)
        flip()
        reopen?()
        updateWidget()
    }
}

struct MadeUpSwitch: View {
    @Environment(AppState.self) private var app

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(app.isMadeUp ? "These friends are made up. Nothing here leaves your phone, and your real account is waiting." : "Fill the app with made-up friends. Nothing leaves your phone, and your real account stays as it is.").font(.archivo(15)).lineSpacing(3)
            Button(app.isMadeUp ? "Back to the real app" : "Try it with made-up friends") { app.isMadeUp ? app.leaveMadeUp() : app.tryMadeUp() }.buttonStyle(.second)
        }
    }
}

private struct MadeUpTag: ViewModifier {
    @Environment(AppState.self) private var app
    private static let long = 92.0, thick = 17.0, height = 0.3

    func body(content: Content) -> some View {
        content.overlay {
            if app.isMadeUp {
                GeometryReader { space in
                    Text("made-up friends").font(.archivo(11, 700)).foregroundStyle(Color.pen).frame(width: Self.long, height: Self.thick).background(.white, in: UnevenRoundedRectangle(bottomLeadingRadius: 5, bottomTrailingRadius: 5))
                        .shadow(color: .black.opacity(0.18), radius: 2, y: 1).rotationEffect(.degrees(-90)).position(x: Self.thick / 2, y: space.size.height * Self.height)
                }
                .allowsHitTesting(false)
            }
        }
    }
}
#endif
