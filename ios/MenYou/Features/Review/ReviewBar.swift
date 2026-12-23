import SwiftUI

struct ReviewBar: View {
    @Environment(AppState.self) private var app
    let dish: Dish

    var body: some View {
        let me = app.feed?.me ?? "", chomped = dish.bites.contains(me)
        HStack(spacing: 8) {
            Button { app.chomp(dish) } label: {
                HStack(spacing: 8) {
                    Image("icon-chomp").resizable().frame(width: 20, height: 20)
                    Text(chomped ? "Chomped" : "Chomp")
                }
                .foregroundStyle(chomped ? Color.faint : .white)
            }
            .buttonStyle(PillButton(kind: chomped ? .quiet : .ink))
            Button(dish.reviews.contains { $0.who == me } ? "Redo review" : "Review") { app.openReview(dish) }.buttonStyle(.outline)
        }
    }
}
