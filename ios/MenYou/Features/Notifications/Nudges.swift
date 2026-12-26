import SwiftUI

enum Nudges {
    static let offeredWidget = "offered-widget", askedPush = "asked-push", tookPart = "took-part", heardSomeone = "heard-someone", visits = "visits", peeked = "peeked"

    static func did(_ thing: String) -> Bool { UserDefaults.pocket.bool(forKey: thing) }
    static func mark(_ thing: String) { UserDefaults.pocket.set(true, forKey: thing) }
    static func forget() { [offeredWidget, askedPush, tookPart, heardSomeone, visits, peeked].forEach(UserDefaults.pocket.removeObject) }
}

extension AppState {
    private var calm: Bool {
        screen == .home && sheet == nil && visit == nil && tab != .friends && !cameraOpen && recording == nil && playing == nil && chomping == nil && mouthFull == nil && outgoing == nil && !busy && toast.isEmpty && card == nil && !seesRace && !room.isServing && !watchingTheWeek
    }

    func startVisit() {
        note("opened")
        nudged = false
        UserDefaults.pocket.set(UserDefaults.pocket.integer(forKey: Nudges.visits) + 1, forKey: Nudges.visits)
        lookBackAtTheWeek()
        Task { await shareSqueak() }
        nudge()
    }

    func tookPart() {
        Nudges.mark(Nudges.tookPart)
        nudge()
    }

    func heardSomeone() {
        guard !Nudges.did(Nudges.heardSomeone) else { return }
        Nudges.mark(Nudges.heardSomeone)
        nudge()
    }

    private func nudge() {
        nudging?.cancel()
        guard !nudged else { return }
        nudging = Task {
            guard let next = await nextNudge() else { return }
            while weekIsComing || watchingTheWeek { try? await Task.sleep(for: .milliseconds(300)); if Task.isCancelled { return } }
            await waitForCalm()
            guard !Task.isCancelled, !nudged else { return }
            if case .push = next { Nudges.mark(Nudges.askedPush) } else { Nudges.mark(Nudges.offeredWidget) }
            nudged = true
            sheet = next
        }
    }

    func waitForCalm() async {
        var calmFor = 0
        while calmFor < 5, !Task.isCancelled {
            try? await Task.sleep(for: .milliseconds(200))
            calmFor = calm ? calmFor + 1 : 0
        }
    }

    private func nextNudge() async -> Sheet? {
        let ready = Nudges.did(Nudges.heardSomeone) || UserDefaults.pocket.integer(forKey: Nudges.visits) > 1
        if ready, !Nudges.did(Nudges.offeredWidget), await !widgetIsPlaced() { return .addWidget }
        return Nudges.did(Nudges.tookPart) && !Nudges.did(Nudges.askedPush) && feed?.pushOn == false ? .push : nil
    }
}
