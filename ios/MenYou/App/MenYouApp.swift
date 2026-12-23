import SwiftUI

@main
struct MenYouApp: App {
    @UIApplicationDelegateAdaptor(Notifications.self) private var notifications
    @AppStorage(Lights.key) private var lightsOn = true
    @State private var app = AppState(kitchen: startingKitchen())

    var body: some Scene {
        WindowGroup {
            RootView()
                .environment(app)
                .preferredColorScheme(lightsOn ? .light : .dark)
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
            if !wishes.contains("-kept") { UserDefaults.standard.set(!wishes.contains("-dark"), forKey: Lights.key) }
            ChefKey.saved = wishes.contains("-joined") ? SampleKitchen.key : nil
            UserDefaults.standard.removeObject(forKey: AppState.asked)
            UserDefaults.standard.set(wishes.contains("-joined") && !wishes.contains("-alone"), forKey: AppState.offeredWidget)
            let sample = SampleKitchen(alone: wishes.contains("-alone"), crowd: wishes.contains("-crowd"), signal: wishes.contains("-offline") ? .none : wishes.contains("-dropout") ? .drops : wishes.contains("-slow") ? .slow : .good)
            sample.hasCamera = !wishes.contains("-nocamera")
            if wishes.contains("-oldfaces") { sample.giveOldFaces(to: ["ben", "eli"]) }
            return sample
        }
        #endif
        return LiveKitchen()
    }
}
