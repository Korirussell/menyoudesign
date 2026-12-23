import UIKit
import UserNotifications

final class Notifications: NSObject, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    var onTap: (() -> Void)?
    private var tappedDish: String?
    private var waiting: [CheckedContinuation<String?, Never>] = []

    func application(_ application: UIApplication, didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        UNUserNotificationCenter.current().delegate = self
        return true
    }

    func turnOn() async -> String? {
        guard (try? await UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound])) == true else { return nil }
        return await withCheckedContinuation {
            waiting.append($0)
            UIApplication.shared.registerForRemoteNotifications()
        }
    }

    func takeTappedDish() -> String? {
        defer { tappedDish = nil }
        return tappedDish
    }

    func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken token: Data) {
        answer(token.map { String(format: "%02x", $0) }.joined())
    }

    func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: any Error) { answer(nil) }

    private func answer(_ token: String?) {
        waiting.forEach { $0.resume(returning: token) }
        waiting = []
    }

    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification) async -> UNNotificationPresentationOptions { [.banner, .sound] }

    func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse) async {
        tappedDish = response.notification.request.content.userInfo["dish"] as? String
        onTap?()
    }
}
