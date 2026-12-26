import SwiftUI

struct TalkButton: View {
    let tap: () -> Void

    var body: some View {
        Button(action: tap) { Icon.mic.frame(width: 22, height: 22).foregroundStyle(Color.ink).frame(width: 44, height: 44).background(Color.ink.opacity(0.07), in: .circle).contentShape(.circle) }
            .buttonStyle(Tapped()).onAppear { Ears.warmUp() }
            .accessibilityLabel("Use your real voice")
    }
}
