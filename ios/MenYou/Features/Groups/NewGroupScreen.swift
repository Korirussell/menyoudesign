import SwiftUI

struct NewGroupScreen: View {
    static let cloth: UInt32 = 0xC5D5A8
    @Environment(AppState.self) private var app
    @State private var name = ""
    @State private var picked: [String] = []
    @State private var makeId = UUID().uuidString
    private static let longest = 24, across = Array(repeating: GridItem(.flexible(), spacing: 6), count: 4), manyNames = 2

    private var friends: [Member] { (app.feed?.friends ?? []).compactMap(app.member) }
    private var title: String { name.trimmingCharacters(in: .whitespaces) }

    private var hint: String {
        let missing = AppState.fewestToRace - 1 - picked.count
        return missing > 0 ? "A clean plate race needs \(AppState.fewestToRace) people, so \(missing) more to race." : "Each of them gets one invite. No code."
    }

    private var invites: String {
        if picked.isEmpty { return "Tap your friends" }
        return title.isEmpty ? "Name it first" : "Invite " + (picked.count > Self.manyNames ? "\(picked.count) friends" : picked.map(app.name).formatted(.list(type: .and)))
    }

    var body: some View {
        VStack(spacing: 0) {
            TopBar(title: "New group") { app.visit = nil }
            ScrollView {
                VStack(spacing: 0) {
                    TextField("Group name", text: $name, prompt: Text("Name it").foregroundStyle(Color.quiet)).font(.archivo(28, 900)).tracking(-1.2).multilineTextAlignment(.center).textFieldStyle(.plain).tint(.tomato).submitLabel(.done).accessibilityLabel("Group name")
                        .padding(.horizontal, 14).frame(minHeight: 68).onPaperSlip(turn: -1).padding(.horizontal, 16).padding(.top, 22)
                        .onChange(of: name) { _, words in name = words.fitting(Self.longest) }
                    RoundTable(guests: ([app.feed?.me ?? ""] + picked).map { RoundTable.Guest(id: $0, face: app.face($0), isWaiting: false) })
                    LazyVGrid(columns: Self.across, spacing: 6) { ForEach(friends) { friend in seat(friend) } }
                    Text(hint).font(.archivo(16, 600)).lineSpacing(3).frame(maxWidth: .infinity, alignment: .leading).padding(.top, 14)
                }
                .padding(.horizontal, 18).padding(.bottom, 20)
            }
            .scrollIndicators(.hidden).scrollDismissesKeyboard(.immediately)
            Button(invites) { app.makeGroup(title, with: picked, id: makeId) }.buttonStyle(.main).disabled(picked.isEmpty || title.isEmpty).padding(.horizontal, 18).padding(.vertical, 10)
        }
        .onCloth(Self.cloth)
    }

    private func seat(_ friend: Member) -> some View {
        let on = picked.contains(friend.id)
        return Button { tap(friend.id) } label: {
            VStack(spacing: 4) {
                ChefHead(face: app.face(friend.id), size: 52).padding(.top, 22)
                Text(friend.name).font(.archivo(15, 700)).lineLimit(1).foregroundStyle(on ? .paper : Color.ink)
            }
            .padding(.horizontal, 4).padding(.bottom, 9).frame(maxWidth: .infinity).background(on ? Color.ink : .clear, in: .rect(cornerRadius: 22)).contentShape(.rect)
        }
        .buttonStyle(.plain).accessibilityLabel(friend.name).accessibilityAddTraits(on ? .isSelected : [])
    }

    private func tap(_ friend: String) {
        if let i = picked.firstIndex(of: friend) { picked.remove(at: i) } else if picked.count < Crew.most - 1 {
            picked.append(friend)
            app.speaker.effect(Effects.pop)
        } else { app.say("\(Crew.most) people is the most, with you") }
    }
}
