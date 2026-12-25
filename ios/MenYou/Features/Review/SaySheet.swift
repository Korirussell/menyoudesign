import SwiftUI

struct SaySheet: View {
    @Environment(AppState.self) private var app
    let dish: Dish
    let to: String?
    @State var words: String
    @FocusState private var writing: Bool
    static let headroom = 92.0
    private static let headWide = 88.0

    private var me: String { app.feed?.me ?? "" }
    private var review: Review? { app.feed?.dishes.first { $0.id == dish.id }?.reviews.first { $0.who == to } }
    private var longest: Int { to == nil ? AppState.typedLongest : AppState.comebackLongest }
    private var shortest: Int { to == nil ? AppState.typedShortest : AppState.comebackShortest }
    private var tooShort: Bool { words.trimmingCharacters(in: .whitespaces).count < shortest }

    private var hint: String {
        if let recording = app.recording { return recording.cancelling ? "let go to cancel" : "0:" + String(format: "%02d", Int(recording.ms / 1000)) }
        guard let review else { return "say something" }
        return "comeback to \(app.name(of: review.answering(me).who).lowercased())"
    }

    var body: some View {
        VStack(spacing: 0) {
            ChefHead(face: app.face(me), size: Self.headWide, mouth: app.mouth).offset(y: -36).frame(height: 28)
            if let review, app.recording == nil { Text("“\(review.answering(me).said)”").font(.archivo(15)).foregroundStyle(Color.soft).multilineTextAlignment(.center).lineLimit(2).padding(.bottom, 8) }
            Text(hint).font(Font(Archivo.cut(34, weight: 900))).tracking(-1.9).monospacedDigit().multilineTextAlignment(.center).lineLimit(2).minimumScaleFactor(0.6).frame(minHeight: 34)
            ZStack {
                choices.opacity(app.recording == nil ? 1 : 0).allowsHitTesting(app.recording == nil).accessibilityHidden(app.recording != nil)
                if let recording = app.recording { Text(recording.hint).font(.archivo(15)).foregroundStyle(Color.soft) }
            }
            .padding(.top, 4).padding(.bottom, 8)
            HStack(spacing: 8) {
                typing
                TalkButton(dish: dish, purpose: review.map { .comeback(to: $0.who) } ?? .review)
            }
        }
        .onAppear { writing = true }
        .onDisappear { app.hush() }
    }

    @ViewBuilder private var choices: some View {
        if to == nil {
            VStack(spacing: 0) {
                ForEach(StarterLines.lines(for: dish), id: \.mood) { line in
                    Button { app.sendTyped(line.text, about: dish) } label: { Text(line.text).font(.archivo(16)).multilineTextAlignment(.center).frame(maxWidth: .infinity, minHeight: 44).contentShape(.rect) }
                        .accessibilityHint("Sends it as your review").accessibilityIdentifier("starter")
                }
            }
        } else if let mine = review?.mine(me) {
            Button { app.takeBack(mine) } label: { Text("Take back “\(mine.said)”").font(.archivo(16)).lineLimit(1).frame(maxWidth: .infinity, minHeight: 44).contentShape(.rect) }.accessibilityLabel("Take back your comeback")
        } else { Color.clear.frame(height: 20) }
    }

    private var typing: some View {
        HStack(spacing: 8) {
            TextField("Type it", text: $words, prompt: Text(to == nil ? "type your review" : "type your comeback").foregroundStyle(Color.quiet)).font(.archivo(16)).submitLabel(.send).focused($writing).frame(minHeight: 44)
                .onChange(of: words) { _, now in words = now.fitting(longest) }
                .onSubmit { if !tooShort { send() } }
                .accessibilityLabel(to == nil ? "Your review" : "Your comeback")
            Button(action: send) { Icon.play.frame(width: 20, height: 20).foregroundStyle(.paper).frame(width: 44, height: 44).background(Color.ink, in: .circle) }
                .disabled(tooShort).opacity(tooShort ? 0.35 : 1).accessibilityLabel("Send")
        }
        .padding(.leading, 18).padding([.trailing, .vertical], 4)
        .background(Color.ink.opacity(0.07), in: .rect(cornerRadius: 26))
    }

    private func send() {
        if let to { app.sendComeback(words, to: to, on: dish) } else { app.sendTyped(words, about: dish) }
    }
}
