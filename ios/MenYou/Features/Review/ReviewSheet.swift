import SwiftUI

struct ReviewSheet: View {
    @Environment(AppState.self) private var app
    let dish: Dish
    @State var words: String
    @State private var turn = 0

    private var tooShort: Bool { words.trimmingCharacters(in: .whitespaces).count < AppState.typedShortest }

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(alignment: .firstTextBaseline) {
                Text("Review").font(.inter(17, .medium))
                Spacer()
                Text("\(app.name(of: dish.who))'s dish").font(.inter(12)).foregroundStyle(Color.faint).lineLimit(1)
            }
            ZStack(alignment: .topLeading) {
                Color.card
                SmallDish(dish: dish, size: 106).offset(x: 14, y: 22)
                ChefHead(face: app.face(app.feed?.me ?? ""), size: 70, mouth: app.mouth).offset(x: 190, y: 72)
                if app.recording == nil { Bubble(text: words.isEmpty ? "…" : words).frame(maxWidth: 220, alignment: .center).offset(x: 128, y: 8) }
            }
            .frame(height: 150).clipShape(.rect(cornerRadius: 4)).dynamicTypeSize(.large).padding(.top, 12)
            starters.padding(.top, 14)
            if let recording = app.recording { Waveform(recording: recording).frame(maxWidth: .infinity).frame(height: 140) } else { typing }
            HoldButton(dish: dish, label: app.recording?.hint ?? "Hold to talk").padding(.top, 10)
        }
        .onDisappear { app.hush() }
    }

    private var starters: some View {
        VStack(spacing: 6) {
            HStack {
                Text("Need a line? Tap one and change it").font(.inter(12)).foregroundStyle(Color.quiet)
                Spacer()
                Button("More lines") { turn += 1 }.font(.inter(12, .medium)).underline()
            }
            ForEach(StarterLines.lines(for: dish, turn: turn), id: \.mood) { line in
                Button { words = line.text } label: {
                    HStack(spacing: 0) {
                        Text(line.mood.name).font(.inter(11.5)).foregroundStyle(Color.quiet).frame(width: 84, alignment: .leading)
                        Text(line.text).font(.inter(13.5)).lineLimit(1).minimumScaleFactor(0.8)
                        Spacer(minLength: 0)
                    }
                    .padding(.horizontal, 12).frame(height: 38).contentShape(.rect)
                    .overlay { RoundedRectangle(cornerRadius: 12).strokeBorder(Color.edge, lineWidth: 1.2) }
                }
            }
        }
    }

    private var typing: some View {
        VStack(alignment: .trailing, spacing: 6) {
            TextField("hype it, roast it, or just say it", text: $words).inkField().accessibilityLabel("Your review")
                .onChange(of: words) { _, now in words = now.fitting(AppState.typedLongest) }
            Text("\(words.utf16.count) / \(AppState.typedLongest)").font(.inter(11)).foregroundStyle(Color.faint)
            HStack(spacing: 8) {
                Button(app.playing == nil ? "Hear it" : "Stop") { app.playing == nil ? app.hearTyped(words) : app.hush() }.buttonStyle(.quiet).frame(width: 118)
                Button("Post review") { app.sendTyped(words, about: dish) }.buttonStyle(.outline)
            }
            .disabled(tooShort)
        }
        .frame(height: 140)
    }
}
