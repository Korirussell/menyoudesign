import SwiftUI

extension AppState {
    private static let calmEvery = 30.0, raceEvery = 3.0, races = 0.0..<120, visitGap = 5 * 60.0

    func enterKitchen() async {
        do { try await refresh() } catch let error as Refused where error.reason == "unknown_chef" {
            return backToTheDoor()
        } catch { say(error.localizedDescription) }
        guard feed?.isByFriends != true || feed?.username != nil else { return screen = .username }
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
        guard watchingTheFeed, let dish = feed?.dishes.first(where: { $0.id == front }) ?? feed?.dishes.first, dish.tables.contains(where: { !$0.clean }), let called = dish.called else { return false }
        return Self.races.contains(Date.now.timeIntervalSince(called))
    }

    func backToTheDoor() {
        ChefKey.saved = nil
        watching?.cancel()
        nudging?.cancel()
        weekTask?.cancel()
        (weeks, stats, watchingTheWeek, wantsStats) = ([], nil, false, false)
        (visit, contacts) = (nil, nil)
        hush()
        pantry.empty()
        sheet = nil
        feed = nil
        pages = []
        dropOutgoing()
        drafts = []
        joining = Joining()
        tab = .feed
        screen = .opening
        Task { await findDoor() }
        updateWidget()
    }

    func refresh() async throws {
        let old = pages, isStale = feed.map(pantry.needsLinks) == true
        var fresh: [Feed] = []
        for i in 0..<max(1, old.count) where i == 0 || fresh.last?.more == true {
            fresh.append(try await page(before: fresh.last?.dishes.last?.at, old: isStale || i >= old.count ? nil : old[i]))
        }
        pages = fresh + pages.dropFirst(max(1, old.count))
        serve()
    }

    func turnThePage() async {
        guard !isTurning, let last = pages.last, last.more == true, let at = last.dishes.last?.at else { return }
        isTurning = true
        defer { isTurning = false }
        guard let next = try? await page(before: at, old: nil), pages.last?.dishes.last?.at == at else { return }
        pages.append(next)
        serve()
    }

    private func page(before: String?, old: Feed?) async throws -> Feed {
        var question: [String: Any] = [:]
        question["before"] = before
        question["have"] = old?.version
        let answer = try await kitchen.ask("feed", question)
        if let old, Feed.isSame(answer) { return old }
        if before == nil { pantry.keep(answer) }
        return try JSONDecoder().decode(Feed.self, from: answer)
    }

    private func serve() {
        guard var served = pages.first else { return }
        for page in pages.dropFirst() {
            let there = Set(served.dishes.map(\.id))
            served.dishes += page.dishes.filter { !there.contains($0.id) }
            served.links.merge(page.links) { new, _ in new }
        }
        pantry.stock(served, from: kitchen)
        rememberBest(before: feed, now: served)
        feed = served
        biting = biting.filter { bite in served.dishes.first { $0.id == bite.key }?.bites.contains(served.me) == false }
        for (dish, size) in biting { putBite(size, on: dish) }
    }

    func serveLeftovers() {
        pages = pantry.lastFeed().map { [$0] } ?? []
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
        } else if notifications?.takeTappedHello() == true, feed?.isByFriends == true, !handsFull { tab = .friends }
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
            visit = nil
            tab = .feed
            scrollTo = dish
        }
    }
}
