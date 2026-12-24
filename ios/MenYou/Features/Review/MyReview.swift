import SwiftUI

struct MyReview: View {
    @Environment(AppState.self) private var app
    let dish: Dish

    var body: some View {
        let me = app.feed?.me ?? "", reviewed = dish.reviews.contains { $0.who == me }, spoke = dish.reviews.contains { $0.thread.contains { $0.who == me } }
        VStack(spacing: 0) {
            if spoke { choice("Hear it") { app.room.stage(dish.id)?.poke(me) } }
            choice(reviewed ? "Say it again" : "Say something") { app.openReview(dish) }
            if reviewed { choice("Take it back") { app.delete(.review(dish, by: me)) } }
        }
    }

    private func choice(_ name: String, _ pick: @escaping () -> Void) -> some View {
        Button { app.sheet = nil; pick() } label: { Text(name).font(.archivo(17)).frame(maxWidth: .infinity, minHeight: 52).contentShape(.rect) }
    }
}
