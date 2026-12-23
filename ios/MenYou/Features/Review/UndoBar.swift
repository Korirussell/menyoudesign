import SwiftUI

struct Outgoing {
    let dish: Dish
    let draft: ReviewDraft
    let levels: [Double]
    let ms: Double
    let replacing: Bool
    var seconds = 0.0
    var closes: Date?
}

extension AppState {
    private static let undoFor = 5.0, undoAfterHearing = 3.0, afterTalking = 500.0

    func offerUndo(_ ready: Outgoing) {
        if outgoing?.dish.id != ready.dish.id { sendOutgoing() }
        outgoing = ready
        sendOutgoing(in: Self.undoFor)
    }

    private func sendOutgoing(in seconds: Double) {
        outgoing?.seconds = seconds
        outgoing?.closes = .now + seconds
        undoTask?.cancel()
        undoTask = Task {
            try? await Task.sleep(for: .seconds(seconds))
            if !Task.isCancelled { sendOutgoing() }
        }
    }

    func sendOutgoing() {
        guard let ready = outgoing else { return }
        dropOutgoing()
        send(ready.draft)
    }

    func dropOutgoing() {
        undoTask?.cancel()
        outgoing = nil
    }

    func takeBack() {
        hush()
        dropOutgoing()
        say("Taken back · nobody heard it")
    }

    func hearOutgoing() {
        guard let ready = outgoing, let me = feed?.me, let sound = ready.draft.files.first?.data else { return }
        hush()
        undoTask?.cancel()
        outgoing?.closes = nil
        if tab != .feed {
            tab = .feed
            scrollTo = ready.dish.id
        }
        let mine = Playing(dish: ready.dish.id, who: me, words: "")
        playing = mine
        speaker.play(sound)
        mouth.say(levels: ready.levels)
        playTask = Task {
            try? await Task.sleep(for: .milliseconds(ready.ms + Self.afterTalking))
            if !Task.isCancelled { hush() }
        }
        undoTask = Task {
            while playing == mine, !Task.isCancelled { try? await Task.sleep(for: .milliseconds(100)) }
            if !Task.isCancelled { sendOutgoing(in: Self.undoAfterHearing) }
        }
    }
}

struct UndoBar: View {
    @Environment(AppState.self) private var app
    let outgoing: Outgoing

    var body: some View {
        HStack(spacing: 0) {
            Text((outgoing.replacing ? "New review goes out" : "Your review goes out") + " in a sec").font(.inter(13.5)).lineLimit(1).minimumScaleFactor(0.8)
            Spacer(minLength: 6)
            button("Hear it") { app.hearOutgoing() }
            button("Undo") { app.takeBack() }.underline()
        }
        .foregroundStyle(.white)
        .padding(.leading, 16).padding(.trailing, 4).padding(.vertical, 4)
        .background(Color.ink)
        .overlay(alignment: .bottomLeading) { timeLeft }
        .clipShape(.rect(cornerRadius: 14))
        .shadow(color: .black.opacity(0.18), radius: 9, y: 6)
        .padding(.horizontal, 16).padding(.bottom, 26)
        .transition(.move(edge: .bottom).combined(with: .opacity))
    }

    private func button(_ name: String, _ tap: @escaping () -> Void) -> some View {
        Button(action: tap) { Text(name).font(.inter(13, .medium)).padding(.horizontal, 11).frame(minHeight: 44).contentShape(.rect) }
    }

    private var timeLeft: some View {
        TimelineView(.animation(paused: outgoing.closes == nil)) { clock in
            let left = outgoing.closes.map { max(0, $0.timeIntervalSince(clock.date)) / outgoing.seconds } ?? 1
            Color(hex: 0xE8837A).frame(height: 3).scaleEffect(x: min(1, left), anchor: .leading)
        }
        .frame(height: 3)
    }
}
