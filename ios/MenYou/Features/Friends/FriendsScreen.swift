import SwiftUI

struct FriendsScreen: View {
    static let cloth: UInt32 = 0xAFCFE8
    @Environment(AppState.self) private var app
    @State private var words = ""
    @State private var found: (words: String, people: [Person])?
    @State private var trouble = ""
    private static let shortest = 3, typing = Duration.milliseconds(450), looksAgain = Duration.seconds(10), settles = Duration.milliseconds(350), points = Duration.seconds(2.5)

    private var wanted: String { words.trimmingCharacters(in: .whitespaces.union(CharacterSet(charactersIn: "@"))) }

    var body: some View {
        ScrollViewReader { reel in page.onChange(of: app.contacts) { point(in: reel) }.onChange(of: app.pointedAt, initial: true) { point(in: reel) } }
    }

    private func point(in reel: ScrollViewProxy) {
        guard let who = app.pointedAt, app.contacts?.knows(who) == true else { return }
        words = ""
        Task {
            try? await Task.sleep(for: Self.settles)
            withAnimation { reel.scrollTo(who, anchor: .center) }
            try? await Task.sleep(for: Self.points)
            if app.pointedAt == who { withAnimation { app.pointedAt = nil } }
        }
    }

    private var page: some View {
        ScrollView {
            LazyVStack(alignment: .leading, spacing: 0) {
                BigTitle(words: "friends").padding(.top, 14).padding(.bottom, 24)
                search
                if !wanted.isEmpty { results } else if let contacts = app.contacts { FriendsList(contacts: contacts) }
            }
            .padding(.horizontal, 18).padding(.bottom, 150)
        }
        .scrollIndicators(.hidden).scrollDismissesKeyboard(.immediately)
        .refreshable { await app.catchUp() }
        .task(id: app.feed?.asksWaiting) {
            while !Task.isCancelled {
                await app.meetFriends()
                try? await Task.sleep(for: Self.looksAgain)
            }
        }
        .task(id: wanted) { await look() }
        .clothBehindClock(Self.cloth).onCloth(Self.cloth)
    }

    private var search: some View {
        HStack(spacing: 10) {
            Image(systemName: "magnifyingglass").font(.system(size: 18, weight: .bold))
            TextField("Search for a friend", text: $words, prompt: Text("Name or username").foregroundStyle(Color.quiet)).textFieldStyle(.plain).tint(.tomato)
                .textInputAutocapitalization(.never).autocorrectionDisabled().submitLabel(.search).accessibilityLabel("Search for a friend")
            if !words.isEmpty { Button { words = "" } label: { Icon.close.frame(width: 18, height: 18).frame(width: 44, height: 44).contentShape(.rect) }.buttonStyle(.plain).accessibilityLabel("Clear search") }
        }
        .font(.archivo(21, 800)).padding(.leading, 16).padding(.trailing, 6).frame(minHeight: 60)
        .background { Rectangle().fill(.paper).shadow(color: Color(hex: 0x280F00).opacity(0.16), radius: 6, y: 5) }.rotationEffect(.degrees(-0.8))
    }

    @ViewBuilder private var results: some View {
        if wanted.count < Self.shortest { line("Type at least 3 letters.") } else if let found, found.words == wanted {
            VStack(spacing: 0) { ForEach(found.people) { person in PersonRow(person: person) { StandingButton(person: person) } } }.padding(.top, 10)
            if found.people.isEmpty { line("Nobody by that name. Ask them for their username, or send them your code.") }
        } else { line(trouble.isEmpty ? "Looking…" : trouble) }
    }

    private func line(_ words: String) -> some View { Text(words).font(.archivo(16, 600)).lineSpacing(3).padding(.vertical, 18) }

    private func look() async {
        let wanted = wanted
        trouble = ""
        guard wanted.count >= Self.shortest else { return found = nil }
        try? await Task.sleep(for: Self.typing)
        guard !Task.isCancelled else { return }
        do {
            let people = try await app.find(wanted)
            if !Task.isCancelled { found = (wanted, people) }
        } catch { if !Task.isCancelled { trouble = error.localizedDescription } }
    }
}

private struct FriendsList: View {
    @Environment(AppState.self) private var app
    let contacts: Contacts

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: 8) {
                Button("Scan a code") { app.visit = .scan }
                Button("My code") { app.visit = .myCode }
            }
            .buttonStyle(.second).padding(.top, 18)
            if !contacts.asks.isEmpty {
                title("Wants to be friends")
                ForEach(contacts.asks) { person in
                    PersonRow(person: person) {
                        Button("No") { app.letGo(person) }.buttonStyle(Pill()).accessibilityLabel("Say no to \(person.name)")
                        StandingButton(person: person)
                        PersonMenu(person: person)
                    }
                }
            }
            ForEach(contacts.invites) { InviteCard(invite: $0).scaleEffect(app.pointedAt == $0.group ? 1.03 : 1).padding(.top, 24) }
            if !contacts.asked.isEmpty {
                title("Waiting for a yes")
                ForEach(contacts.asked) { person in PersonRow(person: person) { StandingButton(person: person) } }
            }
            if !contacts.friends.isEmpty || app.feed?.groups?.isEmpty == false {
                title("Your groups")
                GroupCards(hasFriends: !contacts.friends.isEmpty)
            }
            if contacts.friends.isEmpty {
                Text("Add a friend and their food shows up in your feed. You both have to say yes.").font(.archivo(17, 600)).lineSpacing(3).padding(.top, 26)
            } else {
                title("\(contacts.friends.count) \(contacts.friends.count == 1 ? "friend" : "friends")")
                ForEach(contacts.friends) { person in PersonRow(person: person) { PersonMenu(person: person) } }
            }
            if !contacts.blocked.isEmpty {
                title("Blocked")
                ForEach(contacts.blocked) { person in PersonRow(person: person, words: person.handle) { Button("Unblock") { app.unblock(person) }.buttonStyle(Pill()).accessibilityLabel("Unblock \(person.name)") } }
            }
            Toggle(isOn: Binding { contacts.findable } set: { app.letPeopleFindMe($0) }) {
                VStack(alignment: .leading, spacing: 2) {
                    Text("Let people find me").font(.archivo(17, 700))
                    Text("Search shows your name and username, never your face.").font(.archivo(14))
                }
            }
            .tint(Color.tomato).padding(.top, 34)
        }
    }

    private func title(_ words: String) -> some View { Text(words).font(.archivo(20, 800)).tracking(-0.7).accessibilityAddTraits(.isHeader).padding(.top, 28).padding(.bottom, 8) }
}
