import SwiftUI

struct Playing: Equatable {
    let dish, who, words: String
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
