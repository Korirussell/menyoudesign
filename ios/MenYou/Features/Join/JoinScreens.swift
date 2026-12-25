import SwiftUI

enum Course { static let code: UInt32 = 0xF4D888, rules: UInt32 = 0xC5D5A8, name: UInt32 = 0xF0B4CB, face: UInt32 = 0xAFCFE8 }

struct WelcomeScreen: View {
    @Environment(AppState.self) private var app

    var body: some View {
        @Bindable var app = app
        ScrollView {
            VStack(alignment: .leading, spacing: 0) {
                HStack(alignment: .bottom) {
                    Wordmark(size: 34)
                    Spacer()
                    Muncher(face: .drawn(hat: .tomato), size: 62)
                }
                .padding(.top, 34)
                BigTitle(words: "Eat what your friends cook").padding(.top, 26)
                Text("Post a dish. Friends chomp it and tell you what they think.").font(.archivo(17, 600)).lineSpacing(3).padding(.top, 14)
                Button("Make my chef") { app.comeIn() }.buttonStyle(.main).padding(.top, 34)
                SheetTitle(words: "Already joined?", size: 28).padding(.top, 58)
                Text("Use the chef key from your settings. If you don't have it, text Kori.").font(.archivo(16)).padding(.top, 8)
                TextField("Chef key", text: $app.joining.chefKey, prompt: Text("Chef key").foregroundStyle(Color.quiet)).codeSlip(size: 18, turn: 0.8).padding(.top, 30).padding(.bottom, 20)
                Button("Get back in") { app.comeBack() }.buttonStyle(.second).disabled(ChefKey.tidy(app.joining.chefKey).isEmpty)
                #if DEBUG
                MadeUpSwitch().padding(.top, 40)
                #endif
            }
            .padding(.horizontal, 18).padding(.bottom, 30)
        }
        .scrollDismissesKeyboard(.interactively).scrollIndicators(.hidden)
        .clothBehindClock(Course.code)
        .onCloth(Course.code)
    }
}

struct CodeScreen: View {
    @Environment(AppState.self) private var app

    var body: some View {
        @Bindable var app = app
        ScrollView {
            VStack(alignment: .leading, spacing: 0) {
                HStack(alignment: .bottom) {
                    Wordmark(size: 34)
                    Spacer()
                    Muncher(face: .drawn(hat: .tomato), size: 62)
                }
                .padding(.top, 34)
                BigTitle(words: "What's your group code?").padding(.top, 26)
                Text("It's the 6 letters and numbers in your invite.").font(.archivo(16)).padding(.top, 12)
                TextField("Group code", text: $app.joining.code, prompt: Text("Group code").foregroundStyle(Color.quiet)).codeSlip(size: 34).padding(.top, 34).padding(.bottom, 22)
                Button("Find my group") { app.findGroup() }.buttonStyle(.main).disabled(ChefKey.tidy(app.joining.code).isEmpty)
                SheetTitle(words: "Already joined?", size: 28).padding(.top, 58)
                Text("Use the chef key from your settings. If you don't have it, text Kori.").font(.archivo(16)).padding(.top, 8)
                TextField("Chef key", text: $app.joining.chefKey, prompt: Text("Chef key").foregroundStyle(Color.quiet)).codeSlip(size: 18, turn: 0.8).padding(.top, 30).padding(.bottom, 20)
                Button("Get back in") { app.comeBack() }.buttonStyle(.second).disabled(ChefKey.tidy(app.joining.chefKey).isEmpty)
                #if DEBUG
                MadeUpSwitch().padding(.top, 40)
                #endif
            }
            .padding(.horizontal, 18).padding(.bottom, 30)
        }
        .scrollDismissesKeyboard(.interactively).scrollIndicators(.hidden)
        .clothBehindClock(Course.code)
        .onCloth(Course.code)
    }
}

private extension View {
    func codeSlip(size: Double, turn: Double = -1) -> some View {
        font(.archivo(size, 800)).multilineTextAlignment(.center).textInputAutocapitalization(.characters).autocorrectionDisabled().textFieldStyle(.plain).tint(.tomato)
            .padding(.horizontal, 14).frame(minHeight: 74).onPaperSlip(turn: turn)
    }
}

struct AgreeScreen: View {
    @Environment(AppState.self) private var app
    private var promises: [String] { [
        "This is a test version of MenYou. It saves your name, two face photos, your food photos, your reviews\(app.joining.isByFriends ? ", your chef's three sounds if you record them," : ",") and when you use the app.",
        "Your \(app.joining.isByFriends ? "friends" : "group") can see what you post. Kori can see everything, to fix bugs and learn from the test. Nothing gets posted anywhere else.",
        "Be kind. No hate, harassment or nudity. You can report or hide anything, and Kori can take it down.",
        "You can stop and delete it all at any time in You, or by asking Kori. Everything is deleted by April 1, 2027."
    ] + (app.joining.isByFriends ? ["People who search can find your name and username, never your face. You can turn that off in Friends."] : []) }

    var body: some View {
        @Bindable var app = app
        ScrollView {
            VStack(alignment: .leading, spacing: 0) {
                BigTitle(words: app.joining.isByFriends ? "Before you cook" : "You're joining \(app.joining.room)").padding(.top, 34)
                Text("Read this first. It's what you're saying yes to.").font(.archivo(16)).padding(.top, 12)
                VStack(alignment: .leading, spacing: 12) { ForEach(promises, id: \.self) { Text($0).font(.archivo(15)).lineSpacing(3) } }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(.horizontal, 18).padding(.top, 26).padding(.bottom, 20).onPaperSlip(turn: -0.6).padding(.top, 34).padding(.bottom, 20)
                Tick(words: "I'm 18 or older", on: $app.joining.isAdult)
                Tick(words: "I agree to the test's rules", on: $app.joining.agreed)
                ContactLines(asking: "Questions? Write to Kori.").padding(.top, 14)
            }
            .padding(.horizontal, 18).padding(.bottom, 16)
        }
        .scrollIndicators(.hidden)
        .safeAreaInset(edge: .bottom, spacing: 0) {
            VStack(spacing: 10) {
                Button("Next: your name") { app.screen = .name }.buttonStyle(.main).disabled(!app.joining.isAdult || !app.joining.agreed)
                Button(app.joining.isByFriends ? "Back" : "Not my group") { app.screen = app.joining.isByFriends ? .welcome : .code }.buttonStyle(.clear)
            }
            .padding(.horizontal, 18).padding(.vertical, 10).background { Cloth(color: Course.rules).ignoresSafeArea() }
        }
        .clothBehindClock(Course.rules)
        .onCloth(Course.rules)
    }
}

private struct Tick: View {
    let words: String
    @Binding var on: Bool

    var body: some View {
        Button { on.toggle() } label: {
            HStack(spacing: 12) {
                RoundedRectangle(cornerRadius: 9).fill(on ? Color.ink : .paper.opacity(0.6)).frame(width: 30, height: 30)
                    .overlay { RoundedRectangle(cornerRadius: 9).strokeBorder(Color.ink, lineWidth: 2) }
                    .overlay { if on { Image(systemName: "checkmark").font(.system(size: 14, weight: .heavy)).foregroundStyle(.paper) } }
                Text(words).font(.archivo(17, 600)).multilineTextAlignment(.leading)
            }
            .frame(minHeight: 48).contentShape(.rect)
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(on ? .isSelected : [])
    }
}

struct NameScreen: View {
    @Environment(AppState.self) private var app
    private static let longest = 20
    private var hasFace: Bool { app.joining.closed != nil && app.joining.open != nil }

    var body: some View {
        @Bindable var app = app
        VStack(spacing: 0) {
            TopBar { app.leaveNaming() }
            BigTitle(words: "What do friends call you?").padding(.top, 14)
                .padding(.horizontal, 18)
            TextField("Your name", text: $app.joining.name, prompt: Text("Your name").foregroundStyle(Color.quiet)).font(.archivo(34, 900)).tracking(-1.6).multilineTextAlignment(.center).textFieldStyle(.plain).tint(.tomato).textContentType(.givenName).autocorrectionDisabled()
                .padding(.horizontal, 14).frame(minHeight: 84).onPaperSlip(turn: -1.4).padding(.horizontal, 34).padding(.top, 36).padding(.bottom, 26)
                .onChange(of: app.joining.name) { _, name in app.joining.name = name.fitting(Self.longest) }
            if app.joining.isByFriends {
                UsernameSlip().padding(.horizontal, 34).padding(.bottom, 12)
                Text(app.joining.trouble.isEmpty ? "Friends find you by your username." : app.joining.trouble).font(.archivo(15, app.joining.trouble.isEmpty ? 400 : 800)).padding(.bottom, 22)
            }
            Button(hasFace ? "That's my chef" : "Next: your face") { hasFace ? app.keepFace() : app.leaveName() }.buttonStyle(.main).padding(.horizontal, 18)
                .disabled(app.joining.name.trimmingCharacters(in: .whitespaces).isEmpty || app.joining.isByFriends && !app.joining.hasUsername)
            Spacer(minLength: 0)
        }
        .onCloth(Course.name)
    }
}
