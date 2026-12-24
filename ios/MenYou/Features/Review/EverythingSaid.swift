import SwiftUI

struct EverythingSaid: View {
    @Environment(AppState.self) private var app
    let dish: Dish

    private var now: Dish? { app.feed?.dishes.first { $0.id == dish.id } }

    var body: some View {
        VStack(alignment: .leading, spacing: 22) {
            Text("everything said").font(Font(Archivo.cut(38, weight: 900))).tracking(-2.1).accessibilityAddTraits(.isHeader)
            if let now {
                if let story = now.story { row(Spoken(who: now.who, story: story)) }
                ForEach(now.reviews, id: \.who) { review in
                    VStack(alignment: .leading, spacing: 14) {
                        ForEach(Array(review.thread.enumerated()), id: \.offset) { i, line in
                            row(line, about: (line as? Comeback).map { .comeback(now, $0) } ?? .review(now, by: review.who)).padding(.leading, i == 0 ? 0 : 34)
                        }
                        if let me = app.feed?.me, review.canAnswer(me) {
                            Button(review.mine(me) == nil ? "Comeback" : "Change comeback") { app.openComeback(now, to: review.who) }
                                .font(.archivo(15, 700)).underline().frame(minHeight: 32).contentShape(.rect).padding(.leading, 52)
                                .accessibilityIdentifier("comeback \(review.who)")
                        }
                    }
                }
                if now.story == nil, now.reviews.isEmpty { Text("Nobody's said anything yet").font(.archivo(16)) }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading).padding(.horizontal, 6)
    }

    private func row(_ line: any Line, about thing: Thing? = nil) -> some View {
        HStack(alignment: .bottom, spacing: 12) {
            ChefHead(face: app.face(line.who), size: 40).padding(.top, 12)
            VStack(alignment: .leading, spacing: 1) {
                Text(app.name(of: line.who)).font(.archivo(13)).foregroundStyle(Color.quiet)
                Text(line.said).font(.archivo(16)).fixedSize(horizontal: false, vertical: true)
            }
            .accessibilityElement(children: .combine)
            Spacer(minLength: 0)
            if let thing { MoreButton(thing: thing) }
        }
    }
}
