import SwiftUI

struct Threads: View {
    @Environment(AppState.self) private var app
    let dish: Dish
    @State private var all = false
    private static let few = 2

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            ForEach(dish.reviews.prefix(all ? .max : Self.few), id: \.who) { review in
                VStack(alignment: .leading, spacing: 6) {
                    ForEach(Array(review.thread.enumerated()), id: \.offset) { i, line in
                        HStack(spacing: 4) {
                            LineRow(line: line, size: i == 0 ? 30 : 24) { app.play(dish, review, from: i) }
                            MoreButton(thing: (line as? Comeback).map { .comeback(dish, $0) } ?? .review(dish, by: review.who), size: 36)
                        }
                        .padding(.leading, i == 0 ? 0 : 40)
                    }
                    if let me = app.feed?.me, review.canAnswer(me) {
                        Button(review.mine(me) == nil ? "Comeback" : "Change comeback") { app.openComeback(dish, to: review.who) }
                            .font(.inter(12.5, .medium)).underline().frame(minHeight: 28).contentShape(.rect).padding(.leading, 40)
                            .accessibilityIdentifier("comeback \(review.who)")
                    }
                }
            }
            if !all, dish.reviews.count > Self.few {
                Button("All \(dish.reviews.count) reviews") { withAnimation { all = true } }.font(.inter(12.5)).foregroundStyle(Color.quiet).frame(minHeight: 28)
            }
        }
        .padding(.top, dish.reviews.isEmpty ? 0 : 6)
    }
}

private struct LineRow: View {
    @Environment(AppState.self) private var app
    let line: any Line
    let size: CGFloat
    let play: () -> Void

    var body: some View {
        Button(action: play) {
            HStack(alignment: .center, spacing: 10) {
                ChefHead(face: app.face(line.who), size: size).padding(.top, size * 0.3)
                VStack(alignment: .leading, spacing: 1) {
                    Text(app.name(of: line.who)).font(.inter(11.5)).foregroundStyle(Color.quiet)
                    Text(line.said).font(.inter(13.5)).multilineTextAlignment(.leading)
                }
                Spacer(minLength: 0)
            }
            .contentShape(.rect)
        }
        .accessibilityLabel("Play \(app.name(of: line.who)): \(line.said)")
    }
}
