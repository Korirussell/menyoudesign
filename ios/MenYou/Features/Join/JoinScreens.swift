import SwiftUI

struct CodeScreen: View {
    @Environment(AppState.self) private var app

    var body: some View {
        @Bindable var app = app
        ScrollView {
            VStack(alignment: .leading, spacing: 0) {
                Text("MenYou").font(.hand(64)).frame(maxWidth: .infinity).padding(.top, 40)
                Text("What's your group code?").font(.inter(22, .medium)).padding(.top, 40)
                Text("It's the 6 letters and numbers in your invite.").font(.inter(13)).foregroundStyle(Color.quiet).padding(.top, 8)
                TextField("Group code", text: $app.joining.code).codeField(size: 20).padding(.vertical, 14)
                Button("Find my group") { app.findGroup() }.buttonStyle(.ink).disabled(ChefKey.tidy(app.joining.code).isEmpty)
                Text("Already joined?").font(.inter(16, .medium)).padding(.top, 56)
                Text("Use the chef key from your settings. If you don't have it, text Kori.").font(.inter(13)).foregroundStyle(Color.quiet).padding(.top, 8)
                TextField("Chef key", text: $app.joining.chefKey).codeField(size: 16).padding(.vertical, 14)
                Button("Get back in") { app.comeBack() }.buttonStyle(.quiet).disabled(ChefKey.tidy(app.joining.chefKey).isEmpty)
            }
            .padding(.horizontal, 18)
        }
        .scrollDismissesKeyboard(.interactively)
    }
}

private extension View {
    func codeField(size: CGFloat) -> some View {
        inkField().font(.inter(size)).multilineTextAlignment(.center).textInputAutocapitalization(.characters).autocorrectionDisabled()
    }
}

struct AgreeScreen: View {
    @Environment(AppState.self) private var app
    private let promises = [
        "This is a test version of MenYou. It saves your name, two face photos, your food photos, your reviews, and when you use the app.",
        "Your group can see what you post. Kori can see everything, to fix bugs and learn from the test. Nothing gets posted anywhere else.",
        "Be kind. No hate, harassment or nudity. You can report or hide anything, and Kori can take it down.",
        "You can stop and delete it all at any time in You, or by asking Kori. Everything is deleted by April 1, 2027."
    ]

    var body: some View {
        @Bindable var app = app
        ScrollView {
            VStack(alignment: .leading, spacing: 0) {
                Text("You're joining \(app.joining.room)").font(.inter(22, .medium)).padding(.top, 36)
                Text("Read this first. It's what you're saying yes to.").font(.inter(13)).foregroundStyle(Color.quiet).padding(.top, 8)
                VStack(alignment: .leading, spacing: 10) { ForEach(promises, id: \.self) { Text($0).font(.inter(14)).lineSpacing(4) } }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(16).overlay { RoundedRectangle(cornerRadius: 4).strokeBorder(Color.edge, lineWidth: 1.2) }.padding(.vertical, 16)
                Tick(words: "I'm 18 or older", on: $app.joining.isAdult)
                Tick(words: "I agree to the test's rules", on: $app.joining.agreed)
                ContactLines(asking: "Questions? Write to Kori.").padding(.top, 14)
            }
            .padding(.horizontal, 18).padding(.bottom, 16)
        }
        .overlay(alignment: .top) { Color.paper.frame(height: 0).background { Color.paper.ignoresSafeArea(edges: .top) } }
        .safeAreaInset(edge: .bottom, spacing: 0) {
            VStack(spacing: 10) {
                Button("Next: your name") { app.screen = .name }.buttonStyle(.ink).disabled(!app.joining.isAdult || !app.joining.agreed)
                Button("Not my group") { app.screen = .code }.buttonStyle(.quiet)
            }
            .padding(.horizontal, 18).padding(.vertical, 10).background(Color.paper)
            .overlay(alignment: .top) { Color.line.frame(height: 1) }
        }
    }
}

private struct Tick: View {
    let words: String
    @Binding var on: Bool

    var body: some View {
        Button { on.toggle() } label: {
            HStack(spacing: 12) {
                RoundedRectangle(cornerRadius: 6).fill(on ? Color.ink : .paper).frame(width: 24, height: 24)
                    .overlay { RoundedRectangle(cornerRadius: 6).strokeBorder(Color.ink, lineWidth: 1.2) }
                    .overlay { if on { Image(systemName: "checkmark").font(.system(size: 12, weight: .semibold)).foregroundStyle(.paper) } }
                Text(words).multilineTextAlignment(.leading)
            }
            .frame(minHeight: 44).contentShape(.rect)
        }
        .accessibilityAddTraits(on ? .isSelected : [])
    }
}

struct NameScreen: View {
    @Environment(AppState.self) private var app
    private static let longest = 20

    var body: some View {
        @Bindable var app = app
        VStack(spacing: 14) {
            TopBar(title: "What do friends call you?") { app.screen = .agree }
            TextField("Your name", text: $app.joining.name).inkField().font(.inter(17)).textContentType(.givenName).autocorrectionDisabled().padding(.horizontal, 18)
                .onChange(of: app.joining.name) { _, name in app.joining.name = name.fitting(Self.longest) }
            Button("Next: your face") { app.screen = .face }.buttonStyle(.ink).padding(.horizontal, 18)
                .disabled(app.joining.name.trimmingCharacters(in: .whitespaces).isEmpty)
            Spacer()
        }
    }
}
