import AVFoundation
import SwiftUI

@main
struct MenYouApp: App {
    @UIApplicationDelegateAdaptor(Notifications.self) private var notifications
    @AppStorage(Lights.key) private var lightsOn = true
    @State private var app = AppState(kitchen: startingKitchen())

    var body: some Scene {
        WindowGroup {
            RootView()
                #if DEBUG
                .overlay { ThrowTallyText() }
                #endif
                .id(ObjectIdentifier(app))
                .environment(app)
                .preferredColorScheme(lightsOn ? .light : .dark)
                .onOpenURL { app.open($0) }
                .task(id: ObjectIdentifier(app)) {
                    #if DEBUG
                    app.reopen = { app = AppState(kitchen: ChefKey.isMadeUp ? MadeUpKitchen() : Self.startingKitchen()) }
                    #endif
                    app.notifications = notifications
                    notifications.onTap = { app.openTappedDish() }
                    await app.openDoor()
                    #if DEBUG
                    if ProcessInfo.processInfo.arguments.contains("-seats") {
                        while app.feed == nil { try? await Task.sleep(for: .milliseconds(100)) }
                        let result = SeatCheck.result(for: app)
                        print(result)
                        for _ in 0..<10 {
                            app.say(result)
                            try? await Task.sleep(for: .seconds(2))
                        }
                    }
                    if ProcessInfo.processInfo.arguments.contains("-squeezecheck") {
                        let result = await SqueezeCheck.result(for: app)
                        print(result)
                        app.say(result)
                    }
                    Tilt.pretend = UserDefaults.standard.double(forKey: "lean")
                    if ProcessInfo.processInfo.arguments.contains("-meter") { FrameMeter.shared.start() }
                    if ProcessInfo.processInfo.arguments.contains("-ringing") {
                        while (app.taping?.levels.count ?? 0) < 15 { try? await Task.sleep(for: .milliseconds(100)) }
                        NotificationCenter.default.post(name: AVAudioSession.interruptionNotification, object: nil, userInfo: [AVAudioSessionInterruptionTypeKey: AVAudioSession.InterruptionType.began.rawValue])
                    }
                    if app.kitchen is SampleKitchen, let hello = UserDefaults.standard.string(forKey: "hello")?.split(separator: ",").map(String.init) {
                        try? await Task.sleep(for: .seconds(4))
                        app.greeting = Hello(["about": hello[0], "who": hello[1], "group": hello.last!])
                        app.openTappedDish()
                    }
                    if app.kitchen is SampleKitchen, let dish = UserDefaults.standard.string(forKey: "tapped") {
                        try? await Task.sleep(for: .seconds(12))
                        app.open(URL(string: "menyou://dish/" + dish)!)
                    }
                    #endif
                }
        }
    }

    #if DEBUG
    private static var friends: SampleFriends?
    private static var recording: SampleRecording?
    #endif

    @MainActor private static func startingKitchen() -> any Kitchen {
        #if DEBUG
        let wishes = ProcessInfo.processInfo.arguments
        #if targetEnvironment(simulator)
        if wishes.contains("-sample") {
            if !wishes.contains("-kept") { MadeUpKitchen.forget() }
            if !wishes.contains("-kept") { Pantry.clear() }
            if !wishes.contains("-kept") { UserDefaults.standard.set(!wishes.contains("-dark"), forKey: Lights.key) }
            if wishes.contains("-joined") || !wishes.contains("-kept") { ChefKey.saved = wishes.contains("-joined") ? SampleKitchen.key : nil }
            if !wishes.contains("-kept") {
                ChefKey.forgetJoin()
                Nudges.forget()
                Squeak.mine = nil
                Door.forget()
                UserDefaults.standard.removeObject(forKey: "heard-lines")
                if !wishes.contains("-newhere") { Nudges.mark(Nudges.offeredWidget) }
            }
            let sample = SampleKitchen(alone: wishes.contains("-alone"), pair: wishes.contains("-pair"), crowd: wishes.contains("-crowd"), full: wishes.contains("-full"), signal: wishes.contains("-offline") ? .none : wishes.contains("-dropout") ? .drops : wishes.contains("-lostanswer") ? .loses : wishes.contains("-stumble") ? .stumbles : wishes.contains("-slow") ? .slow : .good)
            Camera.sticks = wishes.contains("-stuckcamera")
            Notifications.sticks = wishes.contains("-stuckpush")
            sample.isOld = wishes.contains("-oldserver")
            sample.hasCamera = !wishes.contains("-nocamera")
            if wishes.contains("-oldfaces") { sample.giveOldFaces(to: ["ben", "eli"]) }
            if wishes.contains("-fullday") { SampleDay.full.lay(on: sample) }
            if wishes.contains("-slowday") { SampleDay.slow.lay(on: sample) }
            if wishes.contains("-sunday") { SampleDay.sunday.lay(on: sample); AppState.pretendsSunday = true; AppState.forgetTheWeek() }
            sample.hasNoGold = wishes.contains("-nogold")
            sample.isNameless = wishes.contains("-nameless")
            sample.isNew = wishes.contains("-nostats")
            if wishes.contains("-race") { SampleDay.race.lay(on: sample) }
            if wishes.contains("-crash") { SampleDay.crash.lay(on: sample) }
            if wishes.contains("-devoured") { sample.devourLeft = false }
            if wishes.contains("-friends") { Self.friends = SampleFriends(in: sample, wishes: wishes) }
            if let folder = UserDefaults.standard.string(forKey: "answers") {
                Self.recording = try! SampleRecording(in: sample, folder: folder, refusing: UserDefaults.standard.string(forKey: "refusing"), log: UserDefaults.standard.string(forKey: "asked"))
                print("MISREAD", Self.recording!.readAll())
            }
            sample.devouredElsewhere = wishes.contains("-devouredelsewhere")
            return sample
        }
        #endif
        if ChefKey.isMadeUp { return MadeUpKitchen() }
        #endif
        return LiveKitchen()
    }
}
