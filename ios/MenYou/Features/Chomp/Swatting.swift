import SwiftUI

extension AppState {
    func swat(_ who: String, off dish: Dish) {
        guard let i = feed?.dishes.firstIndex(where: { $0.id == dish.id }), feed?.dishes[i].swatted?.contains(who) == false else { return }
        feed?.dishes[i].swatted?.append(who)
        say("Swatted \(name(of: who)) · the \(dish.fare.bite) still counts")
        Task {
            do { try await kitchen.ask("swat", ["dish": dish.id, "who": who]) } catch {
                say(error.localizedDescription)
                await refreshQuietly()
            }
        }
    }
}

struct Muncher: View {
    let face: Face
    let size: Double
    @Environment(\.accessibilityReduceMotion) private var still

    var body: some View {
        TimelineView(.animation(minimumInterval: 0.22, paused: still)) { clock in
            ChefHead(face: face, size: size, wide: Int(clock.date.timeIntervalSinceReferenceDate / 0.22) % 2 == 0)
        }
    }
}
