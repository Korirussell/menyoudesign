import SwiftUI

enum Squeak {
    static let usual = 45.0, usualSpeed = 1.45
    private static let deepest = 0.85, highest = 2.2, key = "squeak"

    static var mine: Double? {
        get { UserDefaults.pocket.object(forKey: key) as? Double }
        set { UserDefaults.pocket.set(newValue, forKey: key) }
    }

    static func speed(_ squeak: Double) -> Double {
        let squeak = min(100, max(0, squeak))
        return squeak < usual ? deepest + (usualSpeed - deepest) * squeak / usual : usualSpeed + (highest - usualSpeed) * (squeak - usual) / (100 - usual)
    }
}

struct SqueakSlider: View {
    @Environment(AppState.self) private var app
    var showsHead = false
    @State private var squeak = Squeak.usual
    @State private var sliding = false

    var body: some View {
        HStack(spacing: 14) {
            if showsHead { ChefHead(face: app.face(app.feed?.me ?? ""), size: 50, mouth: app.mouth) }
            VStack(spacing: 0) {
                Text("How squeaky").font(.archivo(16, 600)).frame(maxWidth: .infinity, alignment: .leading)
                Slider(value: Binding { squeak } set: { slide(to: $0.rounded()) }, in: 0...100) { sliding = $0; if !$0 { app.trySqueak() } }
                    .tint(Color.ink).accessibilityLabel("How squeaky").accessibilityValue("\(Int(squeak)) out of 100").accessibilityHint("Low is deep, high is squeaky")
                HStack {
                    Text("deep")
                    Spacer()
                    Text("squeaky")
                }
                .font(.archivo(13)).foregroundStyle(Color.soft)
            }
        }
        .onAppear { squeak = Squeak.mine ?? app.me?.squeak ?? Squeak.usual }
    }

    private func slide(to now: Double) {
        guard now != squeak else { return }
        squeak = now
        app.setSqueak(now)
        if !sliding { app.trySqueak() }
    }
}

extension AppState {
    func setSqueak(_ squeak: Double) {
        Squeak.mine = squeak
        if let me = feed?.me { Gibberish.tune(squeak, of: me) }
    }

    func trySqueak() {
        teaching == nil ? hearMyChef() : tryVoice()
        Task { await shareSqueak() }
    }

    func shareSqueak() async {
        guard me?.squeak != nil, let mine = Squeak.mine, (try? await kitchen.ask("squeak", ["squeak": Int(mine)])) != nil else { return }
        await refreshQuietly()
        if Squeak.mine == mine, me?.squeak == mine { Squeak.mine = nil }
    }
}
