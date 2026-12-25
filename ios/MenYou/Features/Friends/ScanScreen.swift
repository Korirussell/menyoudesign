import SwiftUI

struct ScanScreen: View {
    @Environment(AppState.self) private var app
    @State private var reader = CodeReader()
    @State private var isOff = false
    @State private var tie: AppState.Tie?
    @State private var refused = ""
    @State private var typed = ""
    private static let window = CGSize(width: 354, height: 354)

    var body: some View {
        VStack(spacing: 0) {
            TopBar(title: tie == nil ? "Scan a code" : "") { app.visit = nil }
            if let tie { met(tie) } else { looking }
        }
        .onCloth(MyCodeScreen.cloth)
        .task { await open() }
        .onDisappear { reader.camera.stop() }
    }

    private var looking: some View {
        VStack(spacing: 16) {
            ZStack {
                if isOff {
                    VStack(spacing: 14) {
                        Text("The camera is off. Turn it on for MenYou in Settings, or paste a code.").font(.archivo(16, 600)).multilineTextAlignment(.center)
                        Button("Open Settings") { UIApplication.shared.open(URL(string: UIApplication.openSettingsURLString)!) }.buttonStyle(Pill())
                    }
                    .padding(24).frame(maxWidth: .infinity, maxHeight: .infinity).background(Color.paper.opacity(0.6))
                } else { CameraView(camera: reader.camera) }
                #if DEBUG
                if app.kitchen is SampleKitchen { Color.pen.overlay { QRCode(words: SampleFriends.heldUp.link).padding(14).background(.white).frame(width: 190).rotationEffect(.degrees(4)) } }
                #endif
            }
            .frame(width: Self.window.width, height: Self.window.height).clipShape(.rect(cornerRadius: 28)).shrinksToFit(Self.window)
            Text("Ask a friend to open Friends, then My code. Point your camera at it.").font(.archivo(17, 600)).lineSpacing(3).frame(maxWidth: .infinity, alignment: .leading)
            Spacer(minLength: 0)
            Text("Got a code in a message? Type it here.").font(.archivo(15, 600)).frame(maxWidth: .infinity, alignment: .leading)
            HStack(spacing: 8) {
                TextField("Friend's code", text: $typed, prompt: Text("ABCD-EFGH").foregroundStyle(Color.quiet)).font(.archivo(22, 800)).textFieldStyle(.plain).tint(.tomato)
                    .textInputAutocapitalization(.characters).autocorrectionDisabled().keyboardType(.asciiCapable).submitLabel(.go).accessibilityLabel("Friend's code")
                    .padding(.horizontal, 16).frame(minHeight: 60).background(.paper).onSubmit { read(typed) }
                if typed.isEmpty {
                    PasteButton(payloadType: String.self) { read($0.joined(separator: " ")) }.labelStyle(.iconOnly).buttonBorderShape(.capsule).tint(Color.ink).accessibilityLabel("Paste a code")
                } else { Button("Add") { read(typed) }.buttonStyle(Pill(hot: true)) }
            }
            .padding(.bottom, 20)
        }
        .padding(.horizontal, 18).padding(.top, 10)
    }

    private func met(_ tie: AppState.Tie) -> some View {
        VStack(alignment: .leading, spacing: 18) {
            BigTitle(words: "it's \(tie.name)").padding(.top, 10)
            Spacer(minLength: 0)
            PokeableHead(who: tie.who, size: 190).frame(maxWidth: .infinity).transition(.scale.combined(with: .opacity))
            Spacer(minLength: 0)
            Text(tie.standing == .friends ? "You're friends now. Their food is in your feed." : "Asked. You'll be friends when \(tie.name) says yes.").font(.archivo(18, 600)).lineSpacing(3)
            Button("Done") { app.visit = nil }.buttonStyle(.main).padding(.bottom, 14)
        }
        .padding(.horizontal, 18)
    }

    private func open() async {
        reader.onCode = { words in
            guard let code = FriendCode.read(words), code != refused else { return }
            use(code)
        }
        #if DEBUG
        if let sample = app.kitchen as? SampleKitchen {
            try? await Task.sleep(for: .seconds(2))
            if !Task.isCancelled, sample.hasCamera { reader.onCode(SampleFriends.heldUp.link) }
            return
        }
        #endif
        isOff = await !reader.start()
    }

    private func read(_ words: String) {
        guard let code = FriendCode.read(words) else { return app.say("Codes are 8 letters and numbers, like ABCD-EFGH") }
        use(code)
    }

    private func use(_ code: String) {
        guard !app.busy, tie == nil else { return }
        app.busyWith {
            refused = code
            let met = try await app.use(code: code)
            reader.camera.stop()
            withAnimation(.spring(duration: 0.45, bounce: 0.4)) { tie = met }
            app.speaker.effect(Effects.pop)
        }
    }
}
