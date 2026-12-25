import SwiftUI
import UserNotifications

extension AppState {
    private static let pushedTo = "pushed-to"

    private static let server = {
        #if DEBUG
        "sandbox"
        #else
        "live"
        #endif
    }()

    func turnOnPush() {
        busyWith {
            guard let notifications = self.notifications else { return }
            do { try await self.givePush(notifications.turnOn()) } catch let off as TurnedOff {
                self.sheet = nil
                throw off
            }
            self.sheet = nil
            await self.refreshQuietly()
            self.say("Notifications are on")
        }
    }

    func keepPushFresh() {
        guard feed?.pushOn == true, kitchen is LiveKitchen else { return }
        Task {
            guard await UNUserNotificationCenter.current().notificationSettings().authorizationStatus == .authorized, let token = try? await notifications?.turnOn() else { return }
            try? await givePush(token)
        }
    }

    private func givePush(_ token: String) async throws {
        let endpoint = "apns:\(Self.server):\(token)"
        guard feed?.pushOn != true || UserDefaults.standard.string(forKey: Self.pushedTo) != endpoint else { return }
        try await kitchen.ask("pushOn", ["endpoint": endpoint, "keys": [String: String]()])
        UserDefaults.standard.set(endpoint, forKey: Self.pushedTo)
    }

    func turnOffPush() {
        busyWith {
            try await self.kitchen.ask("pushOff")
            UserDefaults.standard.removeObject(forKey: Self.pushedTo)
            await self.refreshQuietly()
            self.say("Notifications are off")
        }
    }
}

struct PushSheet: View {
    @Environment(AppState.self) private var app

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            SheetTitle(words: "Want to know when friends answer?")
            Text("You'll hear when someone reviews your dish or answers you, and when a friend posts, two a day at most.\(app.feed?.isByFriends == true ? " Friend requests and group invites too." : "")").font(.archivo(16)).foregroundStyle(Color.soft).lineSpacing(3).padding(.top, 12)
            Button("Turn on notifications") { app.turnOnPush() }.buttonStyle(.main).padding(.top, 22)
            Button("Not now") { app.sheet = nil }.buttonStyle(.clear).padding(.top, 10)
        }
    }
}
