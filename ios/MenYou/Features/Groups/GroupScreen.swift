import SwiftUI

struct GroupScreen: View {
    static let cloth: UInt32 = 0xF0B09A
    private static let looksAgain = Duration.seconds(4)
    @Environment(AppState.self) private var app
    @State private var isLeaving = false
    let id: String

    var body: some View {
        VStack(spacing: 0) {
            TopBar { app.visit = nil }
            if let group = app.crew(id) { page(group) } else { BigTitle(words: "That group's gone").padding(18).frame(maxHeight: .infinity, alignment: .top) }
        }
        .onCloth(Self.cloth)
        .task {
            while !Task.isCancelled {
                try? await Task.sleep(for: Self.looksAgain)
                if app.crew(id)?.waiting.isEmpty == false { await app.refreshQuietly() }
            }
        }
    }

    private func page(_ group: Crew) -> some View {
        let away = (app.feed?.friends ?? []).filter { friend in !group.members.contains(friend) && !group.waiting.contains { $0.id == friend } }.compactMap(app.member)
        return ScrollView {
            VStack(alignment: .leading, spacing: 0) {
                BigTitle(words: group.name).padding(.top, 6)
                RoundTable(guests: group.members.map { RoundTable.Guest(id: $0, face: app.face($0), isWaiting: false) } + group.waiting.map { RoundTable.Guest(id: $0.id, face: app.member($0.id) == nil ? .drawn(hat: $0.hat) : app.face($0.id), isWaiting: true) })
                Text(news(of: group)).font(.archivo(17, 600)).lineSpacing(3).padding(.bottom, 18)
                fastest(group)
                if !away.isEmpty {
                    Text("Add a friend").font(.archivo(20, 800)).tracking(-0.7).accessibilityAddTraits(.isHeader).padding(.top, 28).padding(.bottom, 4)
                    if group.isFull { Text("This table's full. \(Crew.most) people is the most.").font(.archivo(16)) } else {
                        ForEach(away) { friend in
                            PersonRow(person: Person(id: friend.id, name: friend.name, username: nil), words: "has to say yes") {
                                Button("Invite") { app.invite(friend.id, to: group) }.buttonStyle(Pill()).accessibilityLabel("Invite \(friend.name)")
                            }
                        }
                    }
                }
                Button("Leave group") { isLeaving = true }.buttonStyle(.plain).font(.archivo(16, 600)).underline().frame(maxWidth: .infinity, minHeight: 44).padding(.top, 24)
                    .confirmationDialog("Leave \(group.name)? You stay friends with everybody.", isPresented: $isLeaving, titleVisibility: .visible) { Button("Leave", role: .destructive) { app.leave(group) } }
            }
            .padding(.horizontal, 18).padding(.bottom, 30)
        }
        .scrollIndicators(.hidden)
        .refreshable { await app.catchUp() }
    }

    private func news(of group: Crew) -> String {
        let missing = AppState.fewestToRace - group.members.count
        let waiting = group.waiting.isEmpty ? "" : "Waiting for \(group.waiting.map(\.name).formatted(.list(type: .and))) to say yes. "
        return waiting + (missing > 0 ? "A clean plate race needs \(AppState.fewestToRace) people, so \(missing) more to go." : "When everybody here eats a plate, it's a clean plate.")
    }

    private func fastest(_ group: Crew) -> some View {
        HStack(spacing: 14) {
            VStack(alignment: .leading, spacing: 2) {
                Text("Fastest plate this week").font(.archivo(17, 700))
                if let gold = group.gold { Text([gold.name, gold.who == app.feed?.me ? "yours" : "by \(app.name(of: gold.who))"].filter { !$0.isEmpty }.joined(separator: ", ")).font(.archivo(14.5)) }
            }
            Spacer(minLength: 0)
            if let took = group.gold?.seconds.took {
                HStack(alignment: .firstTextBaseline, spacing: 5) {
                    Text(took.number).font(Font(Archivo.giant(46))).tracking(-2.8)
                    Text(took.unit.prefix(3)).font(Font(Archivo.giant(26))).tracking(-1.2)
                }
                .fixedSize()
            } else { Text("none yet").font(Font(Archivo.giant(28))).tracking(-1.4) }
        }
        .padding(.vertical, 14)
        .overlay(alignment: .top) { Rectangle().fill(Color.ink).frame(height: 1.6) }.overlay(alignment: .bottom) { Rectangle().fill(Color.ink).frame(height: 1.6) }
        .accessibilityElement(children: .combine)
    }
}
