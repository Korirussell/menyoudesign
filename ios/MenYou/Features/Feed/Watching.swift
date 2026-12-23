import SwiftUI

extension AppState {
    private static let refreshEvery = Duration.seconds(30), visitGap = 5 * 60.0

    func enterKitchen() async {
        do { try await refresh() } catch let error as Refused where error.reason == "unknown_chef" {
            ChefKey.saved = nil
            return screen = .code
        } catch { say(error.localizedDescription) }
        screen = .home
        note("opened")
        openTappedDish()
        watching?.cancel()
        watching = Task {
            while !Task.isCancelled {
                try? await Task.sleep(for: Self.refreshEvery)
                if leftAt == nil { await refreshQuietly() }
            }
        }
    }

    func refresh() async throws {
        let fresh = try JSONDecoder().decode(Feed.self, from: await kitchen.ask("feed"))
        pantry.stock(fresh, from: kitchen)
        feed = fresh
    }

    func refreshQuietly() async { try? await refresh() }

    func phaseChanged(to phase: ScenePhase) {
        if phase == .background {
            leftAt = .now
            hush()
            endHold()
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

    func openTappedDish() {
        guard screen == .home, let dish = notifications?.takeTappedDish() else { return }
        note("tapped_push", dish: dish)
        Task {
            await refreshQuietly()
            sheet = nil
            cameraOpen = false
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
