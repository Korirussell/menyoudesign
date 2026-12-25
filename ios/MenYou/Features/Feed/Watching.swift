import SwiftUI

extension AppState {
    private static let calmEvery = 30.0, raceEvery = 3.0, races = 0.0..<120, visitGap = 5 * 60.0

    func enterKitchen() async {
        do { try await refresh() } catch let error as Refused where error.reason == "unknown_chef" {
            return backToTheDoor()
        } catch { say(error.localizedDescription) }
        screen = .home
        Ears.warmUp()
        startVisit()
        keepPushFresh()
        openTappedDish()
        watching?.cancel()
        watching = Task {
            var asked = Date.now
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(Self.raceEvery))
                guard leftAt == nil, seesRace || Date.now.timeIntervalSince(asked) >= Self.calmEvery else { continue }
                asked = .now
                await refreshQuietly()
            }
        }
    }

    var seesRace: Bool {
        guard watchingTheFeed, let dish = feed?.dishes.first(where: { $0.id == front }) ?? feed?.dishes.first, dish.clean == false, let called = dish.called else { return false }
        return Self.races.contains(Date.now.timeIntervalSince(called))
    }

    func backToTheDoor() {
        ChefKey.saved = nil
        watching?.cancel()
        nudging?.cancel()
        weekTask?.cancel()
        (week, stats, watchingTheWeek, wantsStats) = (nil, nil, false, false)
        hush()
        pantry.empty()
        sheet = nil
        feed = nil
        served = nil
        dropOutgoing()
        drafts = []
        joining = Joining()
        tab = .feed
        screen = .code
        updateWidget()
    }

    func refresh() async throws {
        let have = served.flatMap { pantry.needsLinks(for: $0) ? nil : $0.version }
        let answer = try await kitchen.ask("feed", have.map { ["have": $0] } ?? [:])
        if !Feed.isSame(answer) {
            served = try JSONDecoder().decode(Feed.self, from: answer)
            pantry.keep(answer)
        }
        serve()
    }

    private func serve() {
        guard let served else { return }
        pantry.stock(served, from: kitchen)
        rememberBest(before: feed, now: served)
        feed = served
        biting = biting.filter { bite in served.dishes.first { $0.id == bite.key }?.bites.contains(served.me) == false }
        for (dish, size) in biting { putBite(size, on: dish) }
    }

    func serveLeftovers() {
        served = pantry.lastFeed()
        serve()
        if feed != nil { screen = .home }
    }

    func refreshQuietly() async { try? await refresh() }

    func phaseChanged(to phase: ScenePhase) {
        if phase != .active { dropHold() }
        if phase == .background {
            leftAt = .now
            room.tilt.sense(false)
            hush()
            sendOutgoing()
        } else if phase == .active, let left = leftAt {
            leftAt = nil
            guard ChefKey.saved != nil, screen == .home else { return }
            if Date.now.timeIntervalSince(left) > Self.visitGap { startVisit() }
            Task { await refreshQuietly() }
        }
    }

    func note(_ kind: String, dish: String? = nil, detail: String? = nil) {
        var body = ["kind": kind]
        body["dish"] = dish
        body["detail"] = detail
        Task { _ = try? await kitchen.ask("note", body) }
    }

    func open(_ link: URL) {
        guard link.host() == "dish" else { return }
        linkedDish = link.lastPathComponent
        openTappedDish()
    }

    var handsFull: Bool {
        if screen != .home || cameraOpen || recording != nil { return true }
        switch sheet {
        case .say, .stickers: return true
        default: return false
        }
    }

    func openTappedDish() {
        if let dish = notifications?.takeTappedDish() {
            note("tapped_push", dish: dish)
            linkedDish = dish
        }
        guard let dish = linkedDish else { return }
        if handsFull {
            if screen == .home { say("Got it · that dish opens when you're done here") }
            return
        }
        linkedDish = nil
        Task {
            await refreshQuietly()
            if handsFull { return linkedDish = dish }
            sheet = nil
            tab = .feed
            scrollTo = dish
        }
    }
}
