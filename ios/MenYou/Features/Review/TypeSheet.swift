import SwiftUI

struct TypeSheet: View {
    @Environment(AppState.self) private var app
    let dish: Dish
    @State private var words = ""
    @FocusState private var typing: Bool

    private var tooShort: Bool { words.trimmingCharacters(in: .whitespaces).count < AppState.typedShortest }

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(alignment: .firstTextBaseline) {
                Text("Type a review").font(.inter(17, .medium))
                Spacer()
                Text("\(app.name(of: dish.who))'s dish").font(.inter(12)).foregroundStyle(Color.faint)
            }
            Text("Your chef says it in gibberish.").font(.inter(12.5)).foregroundStyle(Color.quiet).padding(.top, 4)
            ZStack(alignment: .topLeading) {
                Color.card
                SmallDish(dish: dish, size: 106).offset(x: 14, y: 22)
                ChefHead(face: app.face(app.feed?.me ?? ""), size: 70, mouth: app.mouth).offset(x: 190, y: 72)
                Bubble(text: words.isEmpty ? "…" : words).frame(maxWidth: 210, alignment: .center).offset(x: 130, y: 10)
            }
            .frame(height: 150).clipShape(.rect(cornerRadius: 4)).padding(.top, 12)
            TextField("what did you think?", text: $words).inkField().padding(.top, 14).accessibilityLabel("Your review")
                .onChange(of: words) { _, now in words = String(now.prefix(AppState.typedLongest)) }
            HStack {
                Text("Same rules as voice · one review per dish")
                Spacer()
                Text("\(words.count) / \(AppState.typedLongest)")
            }
            .font(.inter(11)).foregroundStyle(Color.faint).padding(.top, 6)
            HStack(spacing: 8) {
                Button(app.playing == nil ? "Hear it" : "Stop") { app.playing == nil ? app.hearTyped(words) : app.hush() }.buttonStyle(.quiet).frame(width: 118)
                Button("Post review") { app.sendTyped(words, about: dish) }.buttonStyle(.ink)
            }
            .disabled(tooShort).padding(.top, 14)
        }
        .onDisappear { app.hush() }
    }
}
