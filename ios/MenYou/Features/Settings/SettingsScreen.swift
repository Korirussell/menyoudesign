import SwiftUI

extension AppState {
    func leaveTest() {
        busyWith {
            try await self.kitchen.ask("leave")
            ChefKey.saved = nil
            self.watching?.cancel()
            self.hush()
            self.pantry.empty()
            self.sheet = nil
            self.feed = nil
            self.dropOutgoing()
            self.unsent = nil
            self.joining = Joining()
            self.tab = .feed
            self.screen = .code
        }
    }
}

struct SettingsScreen: View {
    @Environment(AppState.self) private var app

    private var chefKey: String {
        let key = Array(ChefKey.saved ?? "")
        return Swift.stride(from: 0, to: key.count, by: 4).map { String(key[$0..<min($0 + 4, key.count)]) }.joined(separator: "-")
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 0) {
                VStack(spacing: 10) {
                    PokeableHead(who: app.feed?.me ?? "", size: 96)
                    Text(app.me?.name ?? "").font(.inter(17, .medium))
                    Text(app.feed?.group ?? "").font(.inter(13)).foregroundStyle(Color.quiet)
                    Button("Snap your face again") { app.changeFace() }.buttonStyle(.quiet).frame(width: 220).padding(.top, 6)
                }
                .frame(maxWidth: .infinity).padding(.top, 60).padding(.bottom, 24)
                row("Notifications", app.feed?.pushOn == true ? "On" : "Off") { app.feed?.pushOn == true ? app.turnOffPush() : app.turnOnPush() }
                row("Widget on your home screen", "Show me how") { app.sheet = .addWidget }
                row("Chef key", chefKey) {
                    UIPasteboard.general.string = ChefKey.saved
                    app.say("Chef key copied")
                }
                Text("Save your chef key somewhere. It gets you back in if you lose the app. Anyone who has it can post as you.").font(.inter(13)).foregroundStyle(Color.quiet).lineSpacing(4).padding(.top, 8)
                InviteButton().padding(.top, 24)
                row("Leave and delete everything", "") { app.sheet = .leave }.padding(.top, 20)
                Text("Something broken? Text Kori.").font(.inter(13)).foregroundStyle(Color.quiet).padding(.top, 16)
            }
            .padding(.horizontal, 18).padding(.bottom, 40)
        }
    }

    private func row(_ name: String, _ value: String, _ tap: @escaping () -> Void) -> some View {
        Button(action: tap) {
            HStack {
                Text(name).font(.inter(14)).multilineTextAlignment(.leading)
                Spacer()
                Text(value).font(.inter(13)).foregroundStyle(Color.quiet)
            }
            .frame(minHeight: 52).contentShape(.rect)
        }
        .overlay(alignment: .bottom) { Color.line.frame(height: 1) }
        .disabled(app.busy)
    }
}

struct InviteButton: View {
    @Environment(AppState.self) private var app

    var body: some View {
        ShareLink(item: "Join our table on MenYou. Open the app and type this group code: \(app.feed?.code ?? "")") { Text("Invite your group") }
            .buttonStyle(.ink)
            .simultaneousGesture(TapGesture().onEnded { app.note("invited") })
    }
}

struct LeaveSheet: View {
    @Environment(AppState.self) private var app

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Text("Leave the test?").font(.inter(20, .medium))
            Text("This deletes your face, dishes, reviews and history right away. It can't be undone.").font(.inter(13)).foregroundStyle(Color.quiet).lineSpacing(4).padding(.top, 8)
            Button("Delete everything") { app.leaveTest() }.buttonStyle(.ink).disabled(app.busy).padding(.top, 18)
            Button("Stay") { app.sheet = nil }.buttonStyle(.quiet).padding(.top, 10)
        }
    }
}
