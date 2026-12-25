import SwiftUI

extension AppState {
    func leaveTest() {
        busyWith {
            do { try await self.kitchen.ask("leave") } catch let error as Refused where error.reason == "unknown_chef" {}
            self.backToTheDoor()
        }
    }
}

struct SettingsScreen: View {
    @Environment(AppState.self) private var app

    private var chefKey: String {
        let key = Array(ChefKey.saved ?? "")
        return Swift.stride(from: 0, to: key.count, by: 4).map { String(key[$0..<min($0 + 4, key.count)]) }.joined(separator: "-")
    }

    private var byFriends: Bool { app.feed?.isByFriends == true }

    var body: some View {
        let cloth = app.feed.map { $0.cloth(of: $0.me) } ?? Cloth.plain
        ScrollViewReader { page in ScrollView {
            VStack(alignment: .leading, spacing: 0) {
                ZStack {
                    ServedPlate(picture: nil, plate: .porcelain).scaleEffect(0.86)
                    PokeableHead(who: app.feed?.me ?? "", size: 132).offset(y: 18)
                }
                .frame(minWidth: 0, maxWidth: .infinity).frame(height: 250).padding(.top, 24)
                BigTitle(words: app.me?.name ?? "").padding(.top, 14)
                Text(byFriends ? "@" + (app.feed?.username ?? "") : app.feed?.group ?? "").font(.archivo(17, 600)).padding(.top, 4)
                if byFriends { Button("Friends and groups") { app.tab = .friends }.buttonStyle(.main).padding(.top, 18) } else { InviteButton().padding(.top, 18) }
                Button("Snap your face again") { app.changeFace() }.buttonStyle(.clear).padding(.top, 10).padding(.bottom, 22)
                YourVoice().padding(.bottom, 22)
                #if DEBUG
                MadeUpSwitch().padding(.bottom, 22)
                #endif
                if let stats = app.stats { YourStats(stats: stats).padding(.top, 10).padding(.bottom, 26).id("stats") }
                if app.weeks.count == 1 { row("The week's plates", "Watch") { app.openTheWeek() } }
                if app.weeks.count > 1 { ForEach(app.weeks, id: \.group) { week in row("\(app.crew(week.group ?? "")?.name ?? "The")'s week", "Watch") { app.openTheWeek(week) } } }
                if byFriends {
                    row("Username", "@" + (app.feed?.username ?? "")) {
                        app.joining = Joining()
                        app.joining.username = app.feed?.username ?? ""
                        app.screen = .username
                    }
                }
                row("Notifications", app.feed?.pushOn == true ? "On" : "Off") { app.feed?.pushOn == true ? app.turnOffPush() : app.turnOnPush() }
                row("Widget on your home screen", "Show me how") {
                    Nudges.mark(Nudges.offeredWidget)
                    app.sheet = .addWidget
                }
                if !app.isMadeUp {
                    row("Chef key", chefKey) {
                        UIPasteboard.general.string = ChefKey.saved
                        app.say("Chef key copied")
                    }
                    Text("Save your chef key somewhere. It gets you back in if you lose the app. Anyone who has it can post as you.").font(.archivo(15)).foregroundStyle(Color.soft).lineSpacing(3).padding(.top, 10)
                }
                HiddenPeople()
                #if DEBUG
                if app.kitchen is SampleKitchen { SampleDaySwitch() }
                #endif
                row("Leave and delete everything", "") { app.sheet = .leave }.padding(.top, 20)
                ContactLines(asking: "Something broken, or something not okay? Write to Kori.").padding(.top, 16)
            }
            .padding(.horizontal, 18).padding(.bottom, 150)
        }
        .scrollIndicators(.hidden)
        .task { await app.countUp() }
        .onChange(of: app.wantsStats && app.stats != nil && !app.watchingTheWeek, initial: true) { _, ready in
            guard ready else { return }
            app.wantsStats = false
            withAnimation { page.scrollTo("stats", anchor: .top) }
        } }
        .clothBehindClock(cloth).onCloth(cloth)
    }

    private func row(_ name: String, _ value: String, _ tap: @escaping () -> Void) -> some View {
        Button(action: tap) {
            HStack {
                Text(name).font(.archivo(16, 600)).multilineTextAlignment(.leading)
                Spacer()
                Text(value).font(.archivo(15)).foregroundStyle(Color.soft).multilineTextAlignment(.trailing)
            }
            .padding(.horizontal, 18).frame(minHeight: 56).background(Color.paper.opacity(0.6), in: .rect(cornerRadius: 20)).contentShape(.rect)
        }
        .buttonStyle(.plain).padding(.bottom, 6)
    }
}

struct InviteButton: View {
    @Environment(AppState.self) private var app

    var body: some View {
        ShareLink(item: "Join our table on MenYou. Open the app and type this group code: \(app.feed?.code ?? "")") { Text("Invite your group") }
            .buttonStyle(.main)
            .simultaneousGesture(TapGesture().onEnded { app.note("invited") })
    }
}

struct LeaveSheet: View {
    @Environment(AppState.self) private var app

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            SheetTitle(words: "Leave the test?")
            Text("This deletes your face, dishes, reviews and history right away. It can't be undone.").font(.archivo(16)).foregroundStyle(Color.soft).lineSpacing(3).padding(.top, 12)
            Button("Delete everything") { app.leaveTest() }.buttonStyle(.main).padding(.top, 22)
            Button("Stay") { app.sheet = nil }.buttonStyle(.clear).padding(.top, 10)
        }
    }
}
