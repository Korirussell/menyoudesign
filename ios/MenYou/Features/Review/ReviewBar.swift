import SwiftUI

struct ReviewBar: View {
    @Environment(AppState.self) private var app
    let dish: Dish

    var body: some View {
        VStack(spacing: 10) {
            if app.sizing == dish.id { BiteSizes(dish: dish) }
            HStack(spacing: 8) {
                ChompButton(dish: dish)
                Button(dish.reviews.contains { $0.who == app.feed?.me } ? "Redo review" : "Review") { app.openReview(dish) }.buttonStyle(.outline)
            }
            if app.mouthFull == dish.id { MouthFull(dish: dish) }
        }
        .animation(.spring(duration: 0.35, bounce: 0.3), value: app.mouthFull == dish.id)
    }
}
