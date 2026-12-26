import SwiftUI

struct Saying {
    var to: String?
    var words = ""
    var isStarted = false
}

struct SayField: View {
    @Environment(AppState.self) private var app
    let dish: Dish
    var writing: FocusState<Bool>.Binding

    private var me: String { app.feed?.me ?? "" }
    private var to: String? { app.saying.to }
    private var review: Review? { dish.reviews.first { $0.who == to } }
    private var isMine: Bool { dish.who == me }
    private var reviewed: Bool { dish.reviews.contains { $0.who == me } }
    private var longest: Int { to == nil ? AppState.typedLongest : AppState.comebackLongest }
    private var shortest: Int { to == nil ? AppState.typedShortest : AppState.comebackShortest }
    private var tooShort: Bool { app.saying.words.trimmingCharacters(in: .whitespaces).count < shortest }
    private var prompt: String { to != nil ? "type your reply" : reviewed ? "say it again, it replaces yours" : "say something" }

    var body: some View {
        VStack(spacing: 8) {
            if let recording = app.recording {
                HStack(spacing: 8) {
                    Text("0:" + String(format: "%02d", Int(recording.ms / 1000))).font(.archivo(16, 800)).monospacedDigit()
                    Text(recording.hint).font(.archivo(14)).foregroundStyle(Color.soft)
                    Spacer(minLength: 0)
                }
                .frame(minHeight: 32)
            } else if let review { answering(review) }
            if to != nil || !isMine {
                HStack(spacing: 8) {
                    ChefHead(face: app.face(me), size: 38, mouth: app.recording == nil ? nil : app.mouth).padding(.top, 8)
                    typing
                    TalkButton(dish: dish, purpose: to.map { .comeback(to: $0) } ?? .review)
                }
            } else if !dish.reviews.isEmpty { Text("Tap Reply to answer a friend").font(.archivo(14)).foregroundStyle(Color.soft).frame(minHeight: 32) }
        }
        .padding(.horizontal, 14).padding(.vertical, 8).frame(maxWidth: .infinity)
        .background { Color.paper.opacity(0.94).ignoresSafeArea(edges: .bottom) }
    }

    private func answering(_ review: Review) -> some View {
        HStack(spacing: 8) {
            Text("replying to \(app.name(of: review.answering(me).who)) · “\(review.answering(me).said)”").font(.archivo(14)).foregroundStyle(Color.soft).lineLimit(1)
            Spacer(minLength: 0)
            Button { app.saying = Saying() } label: { Icon.close.frame(width: 14, height: 14).frame(width: 44, height: 32).contentShape(.rect) }.buttonStyle(.plain).accessibilityLabel("Stop replying")
        }
    }

    private var typing: some View {
        @Bindable var app = app
        return HStack(spacing: 8) {
            TextField("Type it", text: $app.saying.words, prompt: Text(prompt).foregroundStyle(Color.quiet)).font(.archivo(16)).submitLabel(.send).focused(writing).frame(minHeight: 44)
                .onChange(of: app.saying.words) { _, now in app.saying.words = now.fitting(longest) }
                .onSubmit { if !tooShort { send() } }
                .accessibilityLabel(to == nil ? "Your review" : "Your reply")
            Button(action: send) { Icon.play.frame(width: 18, height: 18).foregroundStyle(.paper).frame(width: 38, height: 38).background(Color.ink, in: .circle).frame(width: 44, height: 44).contentShape(.circle) }
                .buttonStyle(.plain).disabled(tooShort).opacity(tooShort ? 0.35 : 1).accessibilityLabel("Send")
        }
        .padding(.leading, 16).background(Color.ink.opacity(0.07), in: .rect(cornerRadius: 24))
    }

    private func send() {
        let words = app.saying.words
        if let to {
            app.sendComeback(words, to: to, on: dish)
            app.saying = Saying()
            writing.wrappedValue = false
        } else { app.sendTyped(words, about: dish) }
    }
}
