import SwiftUI

struct Playing: Equatable {
    let dish, who, words: String
}

struct Recording {
    static let cancelsAt = -90.0
    enum Purpose { case review, comeback(to: String), story }
    let dish: Dish?
    let purpose: Purpose
    var ms = 0.0, slide = 0.0
    var levels: [Double] = []
    var cancelling: Bool { slide < Self.cancelsAt }
    private var limits: (shortest: Double, longest: Double, tooShort: String, release: String) {
        switch purpose {
        case .review: (2000, 20000, "Hold a little longer · at least 2 seconds", "post")
        case .comeback: (500, 5000, "Hold it while you talk", "send")
        case .story: (1000, 15000, "Hold a little longer · at least 1 second", "keep it")
        }
    }
    var shortest: Double { limits.shortest }
    var longest: Double { limits.longest }
    var tooShort: String { limits.tooShort }

    var hint: String {
        if cancelling { return "Release to cancel" }
        return ms < shortest && shortest >= 1000 ? "Keep holding · min \(Int(shortest / 1000)) sec" : "Release to \(limits.release) · slide ← to cancel"
    }
}

struct ReviewDraft: Identifiable {
    enum Fate { case sending, failed, retrying }
    let id = UUID()
    var ask = "review", sent = "Your head's on their plate"
    var body: [String: Any]
    let files: [Upload]
    var known: Set<String>?
    var fate = Fate.sending
    var dish: String? { body["dish"] as? String }
    var spot: [String?] { [dish, ask, body["review"] as? String] }
}

extension AppState {
    static let typedShortest = 3, typedLongest = 80
    private static let seatedIn = Duration.milliseconds(300)

    func openReview(_ dish: Dish, with words: String = "") {
        hush()
        mouthFull = nil
        saySomething(on: dish, words: words)
    }

    func saySomething(on dish: Dish, to who: String? = nil, words: String = "") {
        saying = Saying(to: who, words: words, isStarted: true)
        sheet = .words(dish)
    }

    func readWords(of dish: Dish) {
        hush()
        saying = Saying(isStarted: mouthFull == dish.id)
        mouthFull = nil
        sheet = .words(dish)
    }

    func openMine(_ dish: Dish) {
        hush()
        sheet = .mine(dish)
    }

    func beginHold(_ dish: Dish?, for purpose: Recording.Purpose = .review) {
        guard recording == nil else { return }
        if let busyDoing { return say(busyDoing) }
        hush()
        guard recorder.allowed, !Transcript.shouldAsk else {
            return busyWith {
                let allowed = await self.recorder.askToListen()
                if allowed, Transcript.shouldAsk { await Transcript.ask() }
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
        dropSound()
        hush()
    }

    func dropHold(because reason: String = "Stopped when you left") {
        guard recording != nil else { return }
        recordTask?.cancel()
        recording = nil
        mouth.shut()
        _ = recorder.stop()
        say(reason + " · hold to try again")
    }

    func endHold() {
        guard let held = recording else { return }
        recordTask?.cancel()
        recording = nil
        mouth.shut()
        let sound = recorder.stop()
        if held.cancelling { return say("Cancelled") }
        if held.ms < held.shortest { return say(held.tooShort) }
        guard let sound, !sound.isEmpty else { return say("That didn't record. Try again") }
        guard let dish = held.dish else { return tell(Serving.Told(kind: .voice, sound: sound, levels: held.levels, ms: held.ms)) }
        mouthFull = nil
        saying = Saying()
        if case .review = held.purpose { sheet = nil }
        let files = [Upload(name: "recording", type: "audio/mp4", data: sound)]
        switch held.purpose {
        case .review:
            let draft = ReviewDraft(body: ["dish": dish.id, "kind": "voice", "levels": held.levels], files: files)
            offerUndo(Outgoing(dish: dish, draft: draft, levels: held.levels, ms: held.ms, replacing: dish.reviews.contains { $0.who == feed?.me }))
            Task {
                if let words = await Transcript.words(in: sound), outgoing?.draft.id == draft.id { outgoing?.draft.body["words"] = words }
            }
        case .comeback(let who):
            var draft = comeback(to: who, on: dish, ["kind": "voice", "levels": held.levels], files)
            say("Sending…")
            Task {
                draft.body["words"] = await Transcript.words(in: sound)
                send(draft)
            }
        case .story: break
        }
    }

    func sendTyped(_ words: String, about dish: Dish) {
        let words = words.trimmingCharacters(in: .whitespacesAndNewlines)
        guard words.count >= Self.typedShortest else { return say("Type a little more · at least 3 letters") }
        hush()
        saying = Saying()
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
                    if (error as? Refused)?.reason == "bad_words", !draft.files.isEmpty, draft.body["words"] != nil {
                        if let i = drafts.firstIndex(where: { $0.id == draft.id }) { drafts[i].fate = .failed }
                        return unkind = draft
                    }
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
        guard screen == .home, !handsFull, let words = draft.body["words"] as? String, let dish = feed?.dishes.first(where: { $0.id == draft.dish }) else { return }
        saySomething(on: dish, to: draft.body["review"] as? String, words: words)
        try? await Task.sleep(for: .milliseconds(500))
    }

    private func arrived(_ draft: ReviewDraft) {
        throwAway(draft)
        say(draft.sent)
        if draft.ask == "review" { tookPart() }
        Task {
            try? await Task.sleep(for: Self.seatedIn)
            guard let me = feed?.me, let id = draft.dish, watchingTheFeed, let stage = room.stage(id), stage.phase != .feast, !stage.isTalking, abs(stage.offCentre ?? 1) < 0.1 else { return }
            let author = draft.body["review"] as? String ?? me
            guard let review = stage.dish.reviews.first(where: { $0.who == author }), let line = review.thread.last(where: { $0.who == me }) else { return }
            stage.say(mine: line, in: review)
        }
    }

    func throwAway(_ draft: ReviewDraft) { drafts.removeAll { $0.id == draft.id } }
}
