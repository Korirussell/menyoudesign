import UIKit
import UserNotifications

struct TurnedOff: LocalizedError {
    var errorDescription: String? { "Notifications are off. Turn them on in iPhone Settings" }
}

struct NoToken: LocalizedError {
    var errorDescription: String? { "Notifications didn't turn on. Try again in a minute" }
}

struct Hello {
    let about, who: String, group: String?

    init?(_ note: [AnyHashable: Any]) {
        guard let about = note["about"] as? String, let who = note["who"] as? String else { return nil }
        (self.about, self.who, group) = (about, who, note["group"] as? String)
    }
}

final class Notifications: NSObject, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    var onTap: (() -> Void)?
    private var tappedDish: String?, tappedHello: Hello?
    private let token = Reply<String>()
    private static let patience = Duration.seconds(10)
    #if DEBUG
    static var sticks = false
    #endif

    func application(_ application: UIApplication, didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        UNUserNotificationCenter.current().delegate = self
        return true
    }

    func turnOn() async throws -> String {
        #if DEBUG
        if Self.sticks {
            _ = await token.wait(Self.patience) {}
            throw NoToken()
        }
        #endif
        guard (try? await UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound])) == true else { throw TurnedOff() }
        if ChefKey.isMadeUp { return "made-up" }
        guard let given = await token.wait(Self.patience, for: UIApplication.shared.registerForRemoteNotifications) else { throw NoToken() }
        return given
    }

    func takeTappedDish() -> String? {
        defer { tappedDish = nil }
        return tappedDish
    }

    func takeTappedHello() -> Hello? {
        defer { tappedHello = nil }
        return tappedHello
    }

    func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken token: Data) {
        self.token.give(token.map { String(format: "%02x", $0) }.joined())
    }

    func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: any Error) { token.give(nil) }

    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification) async -> UNNotificationPresentationOptions { [.banner, .sound] }

    func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse) async {
        let note = response.notification.request.content.userInfo
        tappedDish = note["dish"] as? String
        tappedHello = Hello(note)
        onTap?()
    }
}
