import SwiftUI

extension Joining {
    static let usernameLength = 3...20

    var hasUsername: Bool { Self.usernameLength.contains(username.count) }

    static func tidy(username: String) -> String {
        String(username.lowercased().filter { $0.isASCII && ($0.isLetter || $0.isNumber || $0 == "_") }.prefix(usernameLength.upperBound))
    }
}

struct UsernameSlip: View {
    @Environment(AppState.self) private var app
    @FocusState private var typing: Bool

    var body: some View {
        @Bindable var app = app
        HStack(spacing: 2) {
            Text("@").foregroundStyle(Color.quiet)
            TextField("Username", text: $app.joining.username, prompt: Text("username").foregroundStyle(Color.quiet)).textFieldStyle(.plain).tint(.tomato)
                .textInputAutocapitalization(.never).autocorrectionDisabled().textContentType(.username).keyboardType(.asciiCapable).accessibilityLabel("Username").focused($typing)
                .onChange(of: app.joining.username) { old, words in
                    app.joining.username = Joining.tidy(username: words)
                    if old != app.joining.username { app.joining.trouble = "" }
                }
                .onChange(of: typing) { if !typing { Task { await app.checkUsername() } } }
        }
        .font(.archivo(24, 800)).tracking(-0.8)
        .padding(.horizontal, 20).frame(minHeight: 68).onPaperSlip(turn: 0.9)
    }
}

struct UsernameScreen: View {
    @Environment(AppState.self) private var app
    private var changes: Bool { app.feed?.username != nil }

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            if changes { TopBar { app.screen = .home }.padding(.horizontal, -16) }
            BigTitle(words: "Pick a username").padding(.top, changes ? 14 : 60)
            Text(changes ? "Friends find you by this. Your old one goes back to anybody." : "No more group codes. Now you have friends, and this is how they find you. Your group and your dishes are still here.").font(.archivo(17, 600)).lineSpacing(3).padding(.top, 14)
            UsernameSlip().padding(.horizontal, 16).padding(.top, 40).padding(.bottom, 26)
            Button("That's me") { app.pickUsername() }.buttonStyle(.main).disabled(!app.joining.hasUsername)
            Text("3 to 20 letters, numbers or _").font(.archivo(14)).foregroundStyle(Color.soft).frame(maxWidth: .infinity).padding(.top, 14)
            Spacer(minLength: 0)
        }
        .padding(.horizontal, 18)
        .onCloth(Course.name)
    }
}
