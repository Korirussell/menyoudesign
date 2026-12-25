import SwiftUI

struct GroupCards: View {
    @Environment(AppState.self) private var app
    let hasFriends: Bool
    private static let across = Array(repeating: GridItem(.flexible(), spacing: 8), count: 2), heads = 5

    var body: some View {
        let groups = app.feed?.groups ?? []
        LazyVGrid(columns: Self.across, spacing: 8) {
            ForEach(groups) { group in Button { app.visit = .group(group.id) } label: { card(group) }.buttonStyle(.plain).accessibilityLabel("\(group.name), \(news(of: group))") }
            if hasFriends {
                Button { app.visit = .newGroup } label: {
                    Text(groups.isEmpty ? "Put friends in a group" : "New group").font(.archivo(18, 800)).multilineTextAlignment(.center).padding(14).frame(maxWidth: .infinity, minHeight: 132)
                        .overlay { RoundedRectangle(cornerRadius: 26).strokeBorder(Color.ink, style: StrokeStyle(lineWidth: 2, dash: [6, 5])) }.contentShape(.rect)
                }
                .buttonStyle(.plain)
            }
        }
    }

    private func news(of group: Crew) -> String {
        if !group.waiting.isEmpty { return "waiting for \(group.waiting.count)" }
        return group.gold.map { "fastest plate \($0.seconds.spoken)" } ?? "no clean plate yet"
    }

    private func card(_ group: Crew) -> some View {
        VStack(alignment: .leading, spacing: 5) {
            Text(group.name.loose).font(Font(Archivo.giant(23))).tracking(-1).lineLimit(2).minimumScaleFactor(0.7)
            Text(news(of: group)).font(.archivo(14, 600)).lineLimit(2)
            Spacer(minLength: 14)
            HStack(spacing: -7) { ForEach(group.members.filter { $0 != app.feed?.me }.prefix(Self.heads), id: \.self) { ChefHead(face: app.face($0), size: 32) } }
        }
        .multilineTextAlignment(.leading).padding(14).frame(maxWidth: .infinity, minHeight: 132, alignment: .topLeading)
        .background { Cloth(color: MyCodeScreen.cloth).clipShape(.rect(cornerRadius: 26)) }
    }
}
