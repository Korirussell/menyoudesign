import SwiftUI

struct ComebackSheet: View {
    @Environment(AppState.self) private var app
    let dish: Dish
    let who: String
    @State private var words = ""

    private var me: String { app.feed?.me ?? "" }
    private var review: Review? { app.feed?.dishes.first { $0.id == dish.id }?.reviews.first { $0.who == who } }
    private var tooShort: Bool { words.trimmingCharacters(in: .whitespaces).count < AppState.comebackShortest }

    var body: some View {
        if let review {
            let theirs = review.answering(me)
            VStack(alignment: .leading, spacing: 12) {
                Text("Comeback to \(app.name(of: theirs.who))").font(.inter(17, .medium))
                ZStack {
                    Color.card
                    HStack {
                        ChefHead(face: app.face(theirs.who), size: 66)
                        Spacer()
                        ChefHead(face: app.face(me), size: 66, mouth: app.mouth)
                    }
                    .padding(.horizontal, 26).padding(.top, 70)
                    Bubble(text: theirs.said).frame(maxWidth: 260, maxHeight: .infinity, alignment: .topLeading).frame(maxWidth: .infinity, alignment: .leading).padding(10)
                }
                .frame(height: 160).clipShape(.rect(cornerRadius: 4)).dynamicTypeSize(.large)
                if let mine = review.mine(me) {
                    HStack {
                        Text("You said: \(mine.said)").font(.inter(12.5)).foregroundStyle(Color.soft).lineLimit(2)
                        Spacer()
                        Button("Remove") { app.takeBack(mine) }.font(.inter(12.5, .medium)).underline().disabled(app.busy)
                    }
                }
                if let recording = app.recording { Waveform(recording: recording).frame(maxWidth: .infinity).frame(height: 130) } else { typing }
                HoldButton(dish: dish, label: app.recording?.hint ?? "Hold to talk · 5 sec", purpose: .comeback(to: who))
            }
        }
    }

    private var typing: some View {
        VStack(alignment: .trailing, spacing: 6) {
            TextField("oh yeah?", text: $words).inkField().accessibilityLabel("Your comeback")
                .onChange(of: words) { _, now in words = now.fitting(AppState.comebackLongest) }
            Text("\(words.utf16.count) / \(AppState.comebackLongest)").font(.inter(11)).foregroundStyle(Color.faint)
            Button("Send") { app.sendComeback(words, to: who, on: dish) }.buttonStyle(.outline).disabled(tooShort)
        }
        .frame(height: 130)
    }
}
