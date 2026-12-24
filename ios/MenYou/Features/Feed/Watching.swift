import SwiftUI

extension AppState {
    private static let refreshEvery = Duration.seconds(30), visitGap = 5 * 60.0

    func enterKitchen() async {
        do { try await refresh() } catch let error as Refused where error.reason == "unknown_chef" {
            return backToTheDoor()
        } catch { say(error.localizedDescription) }
        screen = .home
        Ears.warmUp()
        note("opened")
        keepPushFresh()
        openTappedDish()
        watching?.cancel()
        watching = Task {
            while !Task.isCancelled {
                try? await Task.sleep(for: Self.refreshEvery)
                if leftAt == nil { await refreshQuietly() }
            }
        }
    }

    func backToTheDoor() {
        ChefKey.saved = nil
        watching?.cancel()
        hush()
        pantry.empty()
        sheet = nil
        feed = nil
        dropOutgoing()
        unsent = nil
        joining = Joining()
        tab = .feed
        screen = .code
        updateWidget()
    }

    func refresh() async throws {
        let fresh = try JSONDecoder().decode(Feed.self, from: await kitchen.ask("feed"))
        pantry.stock(fresh, from: kitchen)
        feed = fresh
        offerWidgetOnceInAGroup()
    }

    func refreshQuietly() async { try? await refresh() }

    func phaseChanged(to phase: ScenePhase) {
        if phase != .active { dropHold() }
        if phase == .background {
            leftAt = .now
            hush()
            sendOutgoing()
        } else if phase == .active, let left = leftAt {
            leftAt = nil
            guard ChefKey.saved != nil, screen == .home else { return }
            if Date.now.timeIntervalSince(left) > Self.visitGap { note("opened") }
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
        case .review, .comeback, .stickers: return true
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

    func remove(_ dish: Dish) {
        busyWith {
            let mine = dish.who == self.feed?.me
            if mine { try await self.kitchen.ask("unpost", ["dish": dish.id]) } else { try await self.kitchen.ask("note", ["kind": "reported", "dish": dish.id]) }
            try await self.refresh()
            self.say(mine ? "Dish deleted" : "Reported and hidden")
        }
    }
}
