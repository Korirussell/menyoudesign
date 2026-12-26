import SwiftUI

@Observable @MainActor
final class Taping {
    enum Purpose { case review, comeback(to: String), story }
    enum Stage { case ready, asking, talking(since: Date), squeezing, hearing(VoiceNote) }
    static let clip = "tape", shortest = 0.6
    private static let lastWords = 0.25

    let dish: Dish?
    let purpose: Purpose
    var stage = Stage.ready
    var hint: String?
    var stoppedItself = false
    @ObservationIgnored var levels: [Double] = []
    @ObservationIgnored var words: Task<String?, Never>?

    init(dish: Dish?, purpose: Purpose) { (self.dish, self.purpose) = (dish, purpose) }

    var limit: Double { if case .story = purpose { 8 } else { 5 } }
    var longest: Double { limit * Squeeze.most - Self.lastWords }
    var isStory: Bool { if case .story = purpose { true } else { false } }
    var isTalking: Bool { if case .talking = stage { true } else { false } }
    var note: VoiceNote? { if case .hearing(let note) = stage { note } else { nil } }

    func count(at seconds: Double) -> Int { max(1, Int((seconds < limit ? limit - seconds : limit * Squeeze.most - seconds).rounded(.up))) }

    func line(at seconds: Double) -> String {
        if seconds < limit { return count(at: seconds) <= 2 ? "about to get squeaky" : "your normal voice" }
        return count(at: seconds) <= 3 ? "wrap it up, it stops by itself" : "squeaky now, \((seconds / limit).formatted(.number.precision(.fractionLength(1))))x"
    }
}

extension AppState {
    private static let slowMouth = 110, quickMouth = 70

    func openTaping(_ dish: Dish?, for purpose: Taping.Purpose) {
        if let busyDoing { return say(busyDoing) }
        hush()
        notes.forget()
        taping = Taping(dish: dish, purpose: purpose)
    }

    func closeTaping() {
        stopListening()
        notes.forget()
        taping = nil
    }

    func startTaping() {
        guard let taping, !taping.isTalking else { return }
        hush()
        notes.forget()
        taping.hint = nil
        guard recorder.allowed else {
            taping.stage = .asking
            taping.hint = "say yes to the mic, then talk"
            Task {
                let allowed = await recorder.askToListen()
                guard self.taping === taping else { return }
                taping.stage = .ready
                taping.hint = allowed ? nil : "The mic is off. Allow it in Settings, or type it"
                if allowed { startTaping() }
            }
            return
        }
        do { try recorder.start() } catch { return taping.hint = "The mic didn't open. Try again, or type it" }
        (taping.levels, taping.words, taping.stoppedItself) = ([], nil, false)
        let start = Date.now
        taping.stage = .talking(since: start)
        recordTask = Task {
            while !Task.isCancelled {
                let gone = Date.now.timeIntervalSince(start)
                if gone >= taping.longest {
                    taping.stoppedItself = true
                    return stopTaping()
                }
                let level = recorder.level
                mouth.follow(level)
                while Double(taping.levels.count) * Mouth.levelMs < gone * 1000 { taping.levels.append((level * 100).rounded() / 100) }
                try? await Task.sleep(for: .milliseconds(gone < taping.limit ? Self.slowMouth : Self.quickMouth))
            }
        }
    }

    func stopTaping() {
        guard let taping, case .talking(let start) = taping.stage else { return }
        let gone = Date.now.timeIntervalSince(start), tape = stopListening()
        taping.stage = .ready
        if gone < Taping.shortest { return taping.hint = "too quick, try again" }
        guard var tape, !tape.isEmpty else { return taping.hint = "that one didn't record, try again" }
        #if DEBUG
        if standsIn { (tape, taping.levels) = SampleSpeech.standIn(seconds: gone) ?? (tape, taping.levels) }
        #endif
        taping.stage = .squeezing
        if !Transcript.shouldAsk { taping.words = Task { await Transcript.words(in: tape) } }
        Task {
            let note = await Squeeze.fit(tape, levels: taping.levels, limit: taping.limit)
            guard self.taping === taping else { return }
            guard let note else {
                taping.stage = .ready
                return taping.hint = "that one didn't record, try again"
            }
            taping.stage = .hearing(note)
            play(note.sound, as: Taping.clip, levels: note.levels)
        }
    }

    func redoTaping() {
        notes.forget()
        mouth.shut()
        taping?.stage = .ready
        taping?.hint = nil
    }

    func sendTaping() {
        guard let taping, let note = taping.note else { return }
        let words = taping.words ?? Task {
            if Transcript.shouldAsk { await Transcript.ask() }
            return await Transcript.words(in: note.original)
        }
        closeTaping()
        hush()
        guard let dish = taping.dish else { return tell(Serving.Told(kind: .voice, sound: note.sound, levels: note.levels, ms: note.ms), words: words) }
        mouthFull = nil
        saying = Saying()
        let files = [Upload(name: "recording", type: "audio/mp4", data: note.sound)]
        switch taping.purpose {
        case .review:
            sheet = nil
            let draft = ReviewDraft(body: ["dish": dish.id, "kind": "voice", "levels": note.levels], files: files)
            offerUndo(Outgoing(dish: dish, draft: draft, levels: note.levels, ms: note.ms, replacing: dish.reviews.contains { $0.who == feed?.me }))
            Task { if let words = await words.value, outgoing?.draft.id == draft.id { outgoing?.draft.body["words"] = words } }
        case .comeback(let who):
            var draft = comeback(to: who, on: dish, ["kind": "voice", "levels": note.levels], files)
            say("Sending…")
            Task {
                draft.body["words"] = await words.value
                send(draft)
            }
        case .story: break
        }
    }

    func interrupted() {
        dropTaping(because: "A call stopped it")
        dropSound()
        hush()
    }

    func dropTaping(because reason: String = "Stopped when you left") {
        guard let taping, taping.isTalking else { return }
        stopListening()
        taping.stage = .ready
        taping.hint = reason + ". Tap to try again"
    }

    @discardableResult
    private func stopListening() -> Data? {
        guard taping?.isTalking == true else { return nil }
        recordTask?.cancel()
        mouth.shut()
        return recorder.stop()
    }

    func play(_ sound: Data, as clip: String, levels: [Double], whenDone: @escaping () -> Void = {}) {
        hush()
        do { try notes.load(sound, as: clip, levels: levels) } catch { return say("Couldn't play that one. Try again") }
        notes.play(mouth, whenDone: whenDone)
    }
}
