import SwiftUI

struct EverythingSaid: View {
    @Environment(AppState.self) private var app
    let dish: Dish
    @FocusState private var writing: Bool
    private static let bottom = "bottom"

    private var now: Dish { app.feed?.dishes.first { $0.id == dish.id } ?? dish }
    private var me: String { app.feed?.me ?? "" }
    private var isEmpty: Bool { now.story == nil && now.reviews.isEmpty }

    var body: some View {
        VStack(spacing: 0) {
            HStack(alignment: .top) {
                VStack(alignment: .leading, spacing: 4) {
                    SheetTitle(words: "everything said", size: 34)
                    Text(dish.name.isEmpty ? "\(app.name(of: dish.who).capitalizedFirst)'s \(dish.isDrink ? "drink" : "dish")" : dish.name).font(.archivo(14, 600)).foregroundStyle(Color.soft).lineLimit(1)
                }
                Button { app.sheet = nil } label: { Icon.close.frame(width: 20, height: 20).frame(width: 44, height: 44).background(Color.paper.opacity(0.6), in: .circle).contentShape(.circle) }
                    .buttonStyle(.plain).accessibilityLabel("Close")
            }
            .padding(.horizontal, 18).padding(.top, 20).padding(.bottom, 8)
            ScrollViewReader { page in
                ScrollView {
                    VStack(alignment: .leading, spacing: 18) {
                        if let story = now.story { SaidLine(line: Spoken(who: now.who, story: story), thing: .story(now)) }
                        ForEach(now.reviews, id: \.who) { talk(under: $0) }
                        if isEmpty { Text("Nobody's said anything yet").font(.archivo(16)).foregroundStyle(Color.soft).padding(.top, 8) }
                        Color.clear.frame(height: 1).id(Self.bottom)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading).padding(.leading, 16).padding(.trailing, 8).padding(.vertical, 10)
                }
                .scrollIndicators(.hidden).scrollDismissesKeyboard(.interactively)
                .onChange(of: now.lines.count) { old, count in if count > old, now.lines.contains(where: { $0.who == me }) { withAnimation { page.scrollTo(spot(of: app.saying.to), anchor: .bottom) } } }
                .onChange(of: app.saying.to) { _, to in if let to { withAnimation { page.scrollTo(spot(of: to), anchor: .bottom) } } }
            }
            SayField(dish: now, writing: $writing)
        }
        .onCloth(app.feed?.cloth(of: dish.who) ?? Cloth.plain)
        .presentationDetents([.large]).presentationDragIndicator(.visible).presentationCornerRadius(38)
        .overlay { if let taping = app.taping { RecordNote(taping: taping) } }
        .interactiveDismissDisabled(app.taping != nil)
        .onAppear { if app.saying.isStarted || isEmpty && now.who != me { writing = true } }
        .onDisappear { app.closeTaping(); if app.room.talking == nil { app.hush() }; app.isWriting = false }
        .onChange(of: writing || !app.saying.words.isEmpty) { _, busy in app.isWriting = busy }
    }

    private func spot(of who: String?) -> String { who.map { "talk" + $0 } ?? Self.bottom }

    private func talk(under review: Review) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            SaidLine(line: review, thing: .review(now, by: review.who), reply: review.canAnswer(me) ? { reply(to: review) } : nil, changes: review.mine(me) != nil)
            ForEach(review.comebacks ?? []) { SaidLine(line: $0, thing: .comeback(now, $0)).padding(.leading, 34) }
        }
        .id("talk" + review.who)
    }

    private func reply(to review: Review) {
        app.saying = Saying(to: review.who)
        writing = true
    }
}
