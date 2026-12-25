import SwiftUI

struct FriendsDoor: View {
    @Environment(AppState.self) private var app
    private static let shown = 3

    var body: some View {
        let friends = (app.feed?.friends ?? []).filter { app.feed?.hidden?.contains($0) != true }.prefix(Self.shown), waiting = app.feed?.asksWaiting ?? 0
        Button { app.hush(); app.tab = .friends } label: {
            HStack(spacing: 7) {
                if friends.isEmpty { Text("Add friends").font(.archivo(15, 800)) } else {
                    HStack(spacing: -8) { ForEach(Array(friends), id: \.self) { ChefHead(face: app.face($0), size: 27).offset(y: 4) } }
                }
                if waiting > 0 { Text("\(waiting)").font(.archivo(14, 800)).foregroundStyle(.white).padding(.horizontal, 6).frame(minWidth: 22, minHeight: 22).background(Color.tomato, in: .capsule) }
            }
            .padding(.horizontal, 12).frame(height: 44).background(Color.paper.opacity(0.6), in: .capsule).contentShape(.capsule)
        }
        .buttonStyle(.plain)
        .accessibilityElement(children: .ignore).accessibilityLabel(waiting > 0 ? "Friends, \(waiting) waiting" : "Friends").accessibilityAddTraits(.isButton)
    }
}
