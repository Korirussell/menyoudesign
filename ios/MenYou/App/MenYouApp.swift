import SwiftUI

@main
struct MenYouApp: App {
    @UIApplicationDelegateAdaptor(Notifications.self) private var notifications
    @State private var app = AppState(kitchen: startingKitchen())

    var body: some Scene {
        WindowGroup {
            RootView()
                .environment(app)
                .preferredColorScheme(.light)
                .onOpenURL { app.open($0) }
                .task {
                    app.notifications = notifications
                    notifications.onTap = { app.openTappedDish() }
                    await app.openDoor()
                }
        }
    }

    private static func startingKitchen() -> any Kitchen {
        #if DEBUG
        let wishes = ProcessInfo.processInfo.arguments
        if wishes.contains("-sample") {
            Pantry.clear()
            ChefKey.saved = wishes.contains("-joined") ? SampleKitchen.key : nil
            UserDefaults.standard.removeObject(forKey: AppState.asked)
            UserDefaults.standard.set(wishes.contains("-joined") && !wishes.contains("-alone"), forKey: AppState.offeredWidget)
            return SampleKitchen(alone: wishes.contains("-alone"))
        }
        #endif
        return LiveKitchen()
    }
}
