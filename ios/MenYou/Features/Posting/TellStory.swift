import SwiftUI

struct TellStory: View {
    @Environment(AppState.self) private var app
    @Bindable var serving: Serving
    let back: () -> Void
    @State private var words = ""
    @FocusState private var writing: Bool
    private static let side = 300.0

    private var told: Bool { serving.story != nil }
    private var written: Bool { tidy.count >= Serving.shortestStory }
    private var ready: Bool { told || written }
    private var tidy: String { words.trimmingCharacters(in: .whitespacesAndNewlines) }

    private var hint: String {
        if let recording = app.recording { return recording.cancelling ? "let go to cancel" : "0:" + String(format: "%02d", Int(recording.ms / 1000)) }
        guard let story = serving.story else { return "what's the story?" }
        return story.words.map { "“\($0)”" } ?? "said it out loud · 0:" + String(format: "%02d", max(1, Int(story.ms / 1000)))
    }

    var body: some View {
        VStack(spacing: 0) {
            HStack { Button(action: back) { Icon.back.frame(width: 24, height: 24).frame(width: 44, height: 44).contentShape(.circle) }.accessibilityLabel("Back"); Spacer() }
            dish.frame(maxHeight: Self.side + 10).layoutPriority(-1)
            Text(hint).font(Font(Archivo.cut(told ? 24 : 32, weight: 900))).tracking(-1.4).monospacedDigit().multilineTextAlignment(.center).lineLimit(4).minimumScaleFactor(0.6).frame(minHeight: 60).padding(.top, 10)
            Spacer(minLength: 0)
            if !told { telling }
            Spacer(minLength: 0)
            if app.recording == nil {
                if told { link("Say it again") { app.forgetStory(); writing = true } }
                Button { post() } label: {
                    Text(app.busy ? "Posting…" : ready ? "Post it" : "Skip the story and post").font(.archivo(18, 800)).tracking(-0.4).foregroundStyle(ready ? .white : Color.ink).frame(maxWidth: .infinity, minHeight: 56)
                        .background(ready ? Color.tomato : .ink.opacity(0.09), in: .capsule).contentShape(.capsule)
                }
            } else { Text(app.recording?.hint ?? "").font(.archivo(15)).foregroundStyle(Color.soft).frame(minHeight: 56) }
        }
        .buttonStyle(.plain).padding(.horizontal, 18).padding(.top, 4).padding(.bottom, 12)
        .background(Cloth(color: app.feed?.cloth(of: app.feed?.me ?? "") ?? Cloth.plain).ignoresSafeArea())
        .onAppear { writing = !told }
        .onDisappear { app.dropHold(); app.hush() }
        .confirmationDialog("Some of the written words can't go up", isPresented: $serving.unkind, titleVisibility: .visible) {
            Button("Send my voice without the words") { serving.story?.words = nil; app.post(serving) }
            Button("Say it again") { app.forgetStory(); writing = true }
        }
    }

    private var dish: some View {
        GeometryReader { space in
            let scale = min(1, space.size.height / Self.side)
            ZStack {
                ServedPlate(picture: serving.plate == .photo ? serving.shot.photo : serving.shot.cutout, plate: serving.plate).allowsHitTesting(false)
                Button { app.hearStory() } label: { ChefHead(face: app.face(app.feed?.me ?? ""), size: 64, mouth: app.mouth) }
                    .accessibilityLabel(told ? "Hear it again" : "Your chef").allowsHitTesting(told)
                    .scaleEffect(told ? 1.35 : 2.1).offset(x: told ? 92 : 0, y: told ? 102 : 24)
            }
            .animation(.spring(duration: 0.4, bounce: 0.3), value: told)
            .frame(width: Self.side, height: Self.side).scaleEffect(scale).position(x: space.size.width / 2, y: space.size.height / 2)
        }
    }

    private var telling: some View {
        HStack(spacing: 8) {
            HStack(spacing: 8) {
                TextField("Your story", text: $words, prompt: Text("type the story").foregroundStyle(Color.quiet)).font(.archivo(17)).submitLabel(.done).focused($writing).frame(minHeight: 44)
                    .onChange(of: words) { _, now in words = now.fitting(Serving.longestStory) }.onSubmit(tell).accessibilityLabel("Your story")
                Button(action: tell) { Icon.play.frame(width: 20, height: 20).foregroundStyle(.paper).frame(width: 44, height: 44).background(Color.ink, in: .circle) }
                    .disabled(!written).opacity(written ? 1 : 0.35).accessibilityLabel("Hear it")
            }
            .padding(.leading, 18).padding([.trailing, .vertical], 4).background(Color.paper.opacity(0.6), in: .rect(cornerRadius: 26))
            TalkButton(dish: nil, purpose: .story)
        }
    }

    private func link(_ name: String, _ tap: @escaping () -> Void) -> some View {
        Button(action: tap) { Text(name).font(.archivo(15)).underline().foregroundStyle(Color.soft).frame(minHeight: 44).padding(.horizontal, 12).contentShape(.rect) }
    }

    private func tell() {
        guard written else { return }
        writing = false
        app.tell(Serving.Told(kind: .typed, words: tidy))
    }

    private func post() {
        writing = false
        if !told, written { serving.story = Serving.Told(kind: .typed, words: tidy) }
        app.post(serving)
    }
}
