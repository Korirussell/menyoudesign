import SwiftUI

extension AppState {
    nonisolated static let asked = "asked-push"

    private static let server = {
        #if DEBUG
        "sandbox"
        #else
        "live"
        #endif
    }()

    func offerPush() {
        guard feed?.pushOn == false, !UserDefaults.standard.bool(forKey: Self.asked) else { return }
        Task {
            try? await Task.sleep(for: .seconds(1))
            guard sheet == nil, !UserDefaults.standard.bool(forKey: Self.asked) else { return }
            UserDefaults.standard.set(true, forKey: Self.asked)
            sheet = .push
        }
    }

    func turnOnPush() {
        busyWith {
            guard let token = await self.notifications?.turnOn() else {
                self.sheet = nil
                return self.say("Notifications are off. Turn them on in iPhone Settings")
            }
            try await self.kitchen.ask("pushOn", ["endpoint": "apns:\(Self.server):\(token)", "keys": [String: String]()])
            self.sheet = nil
            await self.refreshQuietly()
            self.say("Notifications are on")
        }
    }

    func turnOffPush() {
        busyWith {
            try await self.kitchen.ask("pushOff")
            await self.refreshQuietly()
            self.say("Notifications are off")
        }
    }
}

struct PushSheet: View {
    @Environment(AppState.self) private var app

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Text("Want to know when friends answer?").font(.inter(20, .medium))
            Text("You'll hear when someone reviews your dish or answers you, and when a friend posts, two a day at most.").font(.inter(13)).foregroundStyle(Color.quiet).lineSpacing(4).padding(.top, 8)
            Button("Turn on notifications") { app.turnOnPush() }.buttonStyle(.ink).disabled(app.busy).padding(.top, 18)
            Button("Not now") { app.sheet = nil }.buttonStyle(.quiet).padding(.top, 10)
        }
    }
}
