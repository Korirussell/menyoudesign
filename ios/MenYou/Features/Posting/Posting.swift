import SwiftUI

extension AppState {
    private static let afterTalking = 400.0

    func openCamera() {
        hush()
        cameraOpen = true
    }

    func closeCamera() {
        hush()
        cameraOpen = false
        serving = nil
    }

    func tell(_ story: Serving.Told, words: Task<String?, Never>? = nil) {
        guard let serving else { return }
        serving.story = story
        serving.listening = words.map { words in
            Task {
                let words = await words.value
                if serving.story?.sound == story.sound { serving.story?.words = words }
            }
        }
        if story.sound == nil { hearStory() }
    }

    func forgetStory() {
        hush()
        serving?.story = nil
    }

    func hearStory() {
        guard let story = serving?.story, let me = feed?.me else { return }
        hush()
        playTask = Task {
            var ms = story.ms
            if let sound = story.sound {
                speaker.play(sound)
                mouth.say(levels: story.levels)
            } else {
                let words = story.words ?? "", made = await Task.detached { Gibberish.speak(words, as: GibberishVoice(of: me)) }.value
                guard !Task.isCancelled else { return }
                speaker.play(made.sound)
                mouth.say(made.beats)
                ms = made.ms
            }
            try? await Task.sleep(for: .milliseconds(ms + Self.afterTalking))
            if !Task.isCancelled { hush() }
        }
    }

    func post(_ serving: Serving) {
        if let busyDoing { return say(busyDoing) }
        var stay = UIBackgroundTaskIdentifier.invalid
        stay = UIApplication.shared.beginBackgroundTask { UIApplication.shared.endBackgroundTask(stay) }
        busyWith {
            defer { UIApplication.shared.endBackgroundTask(stay) }
            self.hush()
            await serving.listening?.value
            guard let order = await serving.order(cookingOnly: self.feed?.cookingOnly == true) else { return self.say("That photo didn't save right. Snap it again") }
            struct Posted: Decodable { let id: String }
            do {
                let answer = try await self.kitchen.ask("post", order.body, files: order.files)
                await self.refreshQuietly()
                self.closeCamera()
                self.tab = .feed
                self.scrollTo = try? JSONDecoder().decode(Posted.self, from: answer).id
                self.say("On the menu! Stickers are under •••")
                self.tookPart()
            } catch let error as Refused where error.reason == "bad_words" && serving.story?.sound != nil && serving.story?.words != nil {
                serving.unkind = true
            }
        }
    }
}
