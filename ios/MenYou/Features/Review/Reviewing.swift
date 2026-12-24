import SwiftUI

struct Playing: Equatable {
    let dish, who, words: String
}

struct Recording {
    static let cancelsAt = -90.0
    enum Purpose { case review, comeback(to: String) }
    let dish: Dish
    let purpose: Purpose
    var ms = 0.0, slide = 0.0
    var levels: [Double] = []
    var cancelling: Bool { slide < Self.cancelsAt }
    var isComeback: Bool { if case .comeback = purpose { true } else { false } }
    var shortest: Double { isComeback ? 500 : 2000 }
    var longest: Double { isComeback ? 5000 : 20000 }

    var hint: String {
        if cancelling { return "Release to cancel" }
        if isComeback { return "Release to send · slide ← to cancel" }
        return ms < shortest ? "Keep holding · min \(Int(shortest / 1000)) sec" : "Release to post · slide ← to cancel"
    }
}

struct ReviewDraft: Identifiable {
    enum Fate { case sending, failed, retrying }
    let id = UUID()
    var ask = "review", sent = "Your head's on their plate"
    let body: [String: Any]
    let files: [Upload]
    var known: Set<String>?
    var fate = Fate.sending
    var dish: String? { body["dish"] as? String }
    var spot: [String?] { [dish, ask, body["review"] as? String] }
}

extension AppState {
    static let typedShortest = 3, typedLongest = 80
    private static let pause = 500.0, leastTurn = 1500.0

    func openReview(_ dish: Dish, with words: String = "") {
        hush()
        mouthFull = nil
        sheet = .review(dish, words)
    }

    func playAll(_ dish: Dish) {
        note("played", dish: dish.id, detail: "all")
        play(dish, dish.reviews.flatMap(\.thread))
    }

    func play(_ dish: Dish, _ review: Review, from line: Int = 0) {
        note("played", dish: dish.id, detail: review.kind.rawValue)
        play(dish, Array(review.thread.dropFirst(line)))
    }

    private func play(_ dish: Dish, _ lines: [any Line]) {
        hush()
        playTask = Task {
            for review in lines {
                playing = Playing(dish: dish.id, who: review.who, words: review.words ?? "")
                do {
                    let ms = try await perform(review)
                    try await Task.sleep(for: .milliseconds(max(Self.leastTurn, ms + Self.pause)))
                    if review.who != feed?.me { heardSomeone() }
                } catch is CancellationError { return } catch {
                    if Task.isCancelled { return }
                    hush()
                    return say("Couldn't play that one. Try again")
                }
            }
            hush()
        }
    }

    private func perform(_ review: any Line) async throws -> Double {
        guard review.kind == .voice, let path = review.recording else { return speak(review.words ?? "", as: review.who) }
        let file = try await pantry.file(path, from: kitchen)
        try Task.checkCancellation()
        let ms = try speaker.play(file: file)
        mouth.say(levels: review.levels ?? [])
        return ms
    }

    @discardableResult
    func speak(_ words: String, as who: String) -> Double {
        let (sound, beats, ms) = Gibberish.speak(words, as: GibberishVoice(of: who))
        speaker.play(sound)
        mouth.say(beats, reactions: Reaction.found(in: words), ms: ms)
        return ms
    }

    func hearTyped(_ words: String) {
        hush()
        guard let me = feed?.me else { return }
        playing = Playing(dish: "", who: me, words: words)
        let ms = speak(words, as: me)
        playTask = Task {
            try? await Task.sleep(for: .milliseconds(ms + 400))
            if !Task.isCancelled { hush() }
        }
    }

    func beginHold(_ dish: Dish, for purpose: Recording.Purpose = .review) {
        guard recording == nil else { return }
        if let busyDoing { return say(busyDoing) }
        hush()
        guard recorder.allowed else {
            return busyWith {
                let allowed = await self.recorder.askToListen()
                if allowed { self.keepMouthFull(Self.afterAllowing) }
                self.say(allowed ? "Mic's on. Now hold to record" : "The mic is off. Allow it in Settings, or type it")
            }
        }
        do { try recorder.start() } catch { return say("The mic didn't open. Try again, or type it") }
        recording = Recording(dish: dish, purpose: purpose)
        let start = ContinuousClock.now
        recordTask = Task {
            while !Task.isCancelled {
                try? await Task.sleep(for: .milliseconds(Mouth.levelMs))
                guard !Task.isCancelled, recording != nil else { return }
                let level = recorder.level
                mouth.follow(level)
                recording?.levels.append((level * 100).rounded() / 100)
                recording?.ms = (ContinuousClock.now - start) / .milliseconds(1)
                if let ms = recording?.ms, let longest = recording?.longest, ms >= longest { endHold() }
            }
        }
    }

    func slideHold(_ dx: Double) { recording?.slide = min(0, dx) }

    func lostHold() {
        guard recording != nil else { return }
        Task {
            try? await Task.sleep(for: .milliseconds(400))
            if UIApplication.shared.applicationState == .active { endHold() } else { dropHold() }
        }
    }

    func interrupted() {
        dropHold(because: "A call stopped it")
        hush()
    }

    func dropHold(because reason: String = "Stopped when you left") {
        guard recording != nil else { return }
        keepMouthFull(Self.afterSlipping)
        recordTask?.cancel()
        recording = nil
        mouth.shut()
        _ = recorder.stop()
        say(reason + " · hold to try again")
    }

    func endHold() {
        guard let held = recording else { return }
        keepMouthFull(Self.afterSlipping)
        recordTask?.cancel()
        recording = nil
        mouth.shut()
        let sound = recorder.stop()
        if held.cancelling { return say("Review cancelled") }
        if held.ms < held.shortest { return say(held.isComeback ? "Hold it while you talk" : "Hold a little longer · at least 2 seconds") }
        guard let sound, !sound.isEmpty else { return say("That didn't record. Try again") }
        sheet = nil
        mouthFull = nil
        let files = [Upload(name: "recording", type: "audio/mp4", data: sound)]
        switch held.purpose {
        case .review:
            let draft = ReviewDraft(body: ["dish": held.dish.id, "kind": "voice", "levels": held.levels], files: files)
            offerUndo(Outgoing(dish: held.dish, draft: draft, levels: held.levels, ms: held.ms, replacing: held.dish.reviews.contains { $0.who == feed?.me }))
        case .comeback(let who): send(comeback(to: who, on: held.dish, ["kind": "voice", "levels": held.levels], files))
        }
    }

    func sendTyped(_ words: String, about dish: Dish) {
        let words = words.trimmingCharacters(in: .whitespacesAndNewlines)
        guard words.count >= Self.typedShortest else { return say("Type a little more · at least 3 letters") }
        hush()
        sheet = nil
        if outgoing?.dish.id == dish.id { dropOutgoing() }
        send(ReviewDraft(body: ["dish": dish.id, "kind": "typed", "words": words], files: []))
    }

    private func mine(like draft: ReviewDraft) -> Set<String> {
        guard let me = feed?.me, let dish = feed?.dishes.first(where: { $0.id == draft.dish }) else { return [] }
        if draft.ask == "review" { return Set(dish.reviews.filter { $0.who == me }.map { ($0.recording ?? "") + ($0.words ?? "") }) }
        return Set(dish.reviews.first { $0.who == draft.body["review"] as? String }?.comebacks?.filter { $0.who == me }.map(\.id) ?? [])
    }

    private func landed(_ draft: ReviewDraft) -> Bool { !mine(like: draft).subtracting(draft.known ?? []).isEmpty }

    func send(_ draft: ReviewDraft) {
        let tried = draft.known != nil
        var draft = draft
        draft.known = draft.known ?? mine(like: draft)
        draft.fate = tried ? .retrying : .sending
        drafts.removeAll { $0.spot == draft.spot }
        drafts.append(draft)
        say("Sending…")
        var stay = UIBackgroundTaskIdentifier.invalid
        stay = UIApplication.shared.beginBackgroundTask { UIApplication.shared.endBackgroundTask(stay) }
        Task {
            defer { UIApplication.shared.endBackgroundTask(stay) }
            if tried { await refreshQuietly() }
            if !tried || !landed(draft) {
                do { try await kitchen.ask(draft.ask, draft.body, files: draft.files) } catch {
                    if let refused = error as? Refused, refused.reason != "bad_file" {
                        throwAway(draft)
                        if refused.reason == "bad_words" { await reword(draft) }
                    } else {
                        await refreshQuietly()
                        if landed(draft) { return arrived(draft) }
                        if let i = drafts.firstIndex(where: { $0.id == draft.id }) { drafts[i].fate = .failed }
                    }
                    return say(error.localizedDescription)
                }
                await refreshQuietly()
            }
            arrived(draft)
        }
    }

    private func reword(_ draft: ReviewDraft) async {
        guard draft.ask == "review", screen == .home, sheet == nil, !cameraOpen, recording == nil, let words = draft.body["words"] as? String, let dish = feed?.dishes.first(where: { $0.id == draft.dish }) else { return }
        openReview(dish, with: words)
        try? await Task.sleep(for: .milliseconds(500))
    }

    private func arrived(_ draft: ReviewDraft) {
        throwAway(draft)
        say(draft.sent)
        if draft.ask == "review" { tookPart() }
    }

    func throwAway(_ draft: ReviewDraft) { drafts.removeAll { $0.id == draft.id } }
}
