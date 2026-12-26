import SwiftUI

@Observable @MainActor
final class Teaching {
    struct Sound { let clip: [Float], file: Data }
    static let hello = "welcome in! table for one?"
    let isNew: Bool
    var sounds: [String: Sound] = [:]
    var holding: String?
    var hasChanged = false
    var saying = ""
    init(isNew: Bool) { self.isNew = isNew }

    var isDone: Bool { sounds.count == Syllable.names.count }
    var next: String? { Syllable.names.first { sounds[$0] == nil } }
}

extension AppState {
    private static let tail = Duration.milliseconds(120), trying = "trying it out", afterTalking = 300.0

    func teach(isNew: Bool = true) {
        hush()
        let new = Teaching(isNew: isNew)
        teaching = new
        screen = .teach
        guard let mine = me?.sounds else { return }
        Task {
            for name in Syllable.names {
                guard let path = mine[name], let file = try? await pantry.file(path, from: kitchen) else { continue }
                let kept = await Task.detached { () -> Teaching.Sound? in
                    guard let clip = Syllable.clip(from: file), let data = try? Data(contentsOf: file) else { return nil }
                    return Teaching.Sound(clip: clip, file: data)
                }.value
                if new.sounds[name] == nil { new.sounds[name] = kept }
            }
        }
    }

    func leaveTeaching() {
        hush()
        dropSound()
        teaching = nil
        screen = .home
    }

    func holdSound(_ name: String) {
        guard let teaching, teaching.holding == nil, !busy else { return }
        hush()
        teaching.saying = ""
        listen(for: name, isHeld: { teaching.holding == name }, hold: { teaching.holding = name }, letGo: letGoOfSound)
    }

    func listen(for name: String, isHeld: @escaping () -> Bool, hold: () -> Void, letGo: @escaping () -> Void) {
        hush()
        guard recorder.allowed else {
            return busyWith { self.say(await self.recorder.askToListen() ? "Mic's on. Now hold and say “\(name)”" : "The mic is off. Allow it in Settings, or skip this") }
        }
        do { try recorder.start() } catch { return say("The mic didn't open. Try again, or skip this") }
        hold()
        let start = ContinuousClock.now
        recordTask = Task {
            while !Task.isCancelled, isHeld() {
                mouth.follow(recorder.level)
                try? await Task.sleep(for: .milliseconds(50))
                if ContinuousClock.now - start > .seconds(Syllable.longest) { letGo() }
            }
        }
    }

    func catchSound(_ name: String) async -> Teaching.Sound? {
        try? await Task.sleep(for: Self.tail)
        mouth.shut()
        let tape = recorder.stop()
        var sound = await Task.detached { tape.flatMap(Syllable.clean) }.value.map { Teaching.Sound(clip: $0.clip, file: $0.file) }
        #if DEBUG
        if standsIn { sound = SampleVoices.sound(name) }
        #endif
        return sound.flatMap { Double($0.clip.count) / Gibberish.rate > Syllable.shortest / 2 ? $0 : nil }
    }

    func missed(_ name: String) { say("Didn't catch that. Hold it and say “\(name)” out loud") }

    func letGoOfSound() {
        guard let teaching, let name = teaching.holding else { return }
        teaching.holding = nil
        recordTask?.cancel()
        busyWith {
            guard let sound = await self.catchSound(name) else { return self.missed(name) }
            teaching.sounds[name] = sound
            teaching.hasChanged = true
            teaching.isDone ? self.tryVoice() : self.hear(name)
        }
    }

    func dropSound() {
        guard teaching?.holding != nil || adding != nil else { return }
        teaching?.holding = nil
        adding = nil
        recordTask?.cancel()
        mouth.shut()
        _ = recorder.stop()
    }

    func hear(_ name: String) {
        guard let sound = teaching?.sounds[name] else { return say("Hold it and say “\(name)”") }
        play(sound, called: name)
    }

    func play(_ sound: Teaching.Sound, called name: String) {
        speak(name + "!") { [who = feed?.me ?? ""] in Gibberish.alone(sound.clip, as: who) }
    }

    func tryVoice() {
        guard let teaching, let me = feed?.me else { return }
        var voice = GibberishVoice(of: me)
        voice.who = Self.trying
        Gibberish.learn(teaching.isDone ? Syllable.names.compactMap { teaching.sounds[$0]?.clip } : nil, of: voice.who)
        Gibberish.tune(Squeak.mine ?? self.me?.squeak, of: voice.who)
        speak(Teaching.hello) { [voice] in Gibberish.speak(Teaching.hello, as: voice) }
    }

    func hearMyChef() {
        guard let me = feed?.me else { return }
        speak(Teaching.hello) { Gibberish.speak(Teaching.hello, as: GibberishVoice(of: me)) }
    }

    private func speak(_ words: String, _ make: @escaping @Sendable () -> (sound: Data, beats: [Beat], ms: Double)) {
        hush()
        playTask = Task {
            let made = await Task.detached(operation: make).value
            guard !Task.isCancelled else { return }
            teaching?.saying = words
            speaker.play(made.sound)
            mouth.say(made.beats)
            try? await Task.sleep(for: .milliseconds(made.ms + Self.afterTalking))
            guard !Task.isCancelled else { return }
            hush()
            teaching?.saying = ""
        }
    }

    func keepSounds() {
        guard let teaching, teaching.isDone else { return }
        guard teaching.hasChanged else { return leaveTeaching() }
        busyWith {
            try await self.kitchen.ask("sounds", files: Syllable.names.map { Upload(name: $0, type: "audio/mp4", data: teaching.sounds[$0]!.file) })
            await self.refreshQuietly()
            self.leaveTeaching()
            self.say("Your chef talks like you now")
        }
    }

    func forgetSounds() {
        busyWith {
            try await self.kitchen.ask("sounds", ["none": true])
            if let me = self.feed?.me { Gibberish.learn(nil, of: me) }
            await self.refreshQuietly()
            self.sheet = nil
            self.say("Your sounds are deleted")
        }
    }
}
