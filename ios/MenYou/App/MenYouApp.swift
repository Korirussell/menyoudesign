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
                .task {
                    app.notifications = notifications
                    notifications.onTap = { app.openTappedDish() }
                    await app.openDoor()
                }
        }
    }

    private static func startingKitchen() -> any Kitchen {
        #if DEBUG
        if ProcessInfo.processInfo.arguments.contains("-sample") { return SampleKitchen(joined: ProcessInfo.processInfo.arguments.contains("-joined")) }
        #endif
        return LiveKitchen()
    }
}
