import SwiftUI

struct FeedScreen: View {
    @Environment(AppState.self) private var app

    var body: some View {
        VStack(spacing: 0) {
            HStack(alignment: .firstTextBaseline) {
                Text("MenYou").font(.hand(36))
                Spacer()
                Text(app.feed?.group ?? "").font(.inter(13)).foregroundStyle(Color.quiet).lineLimit(1)
            }
            .padding(.horizontal, 16).padding(.top, 6)
            if let feed = app.feed { dishes(feed) } else { unreachable }
        }
    }

    private func dishes(_ feed: Feed) -> some View {
        let today = feed.dishes.filter { $0.daysAgo <= 0 }, leftovers = feed.dishes.filter { $0.daysAgo > 0 }
        return ScrollViewReader { reader in
            ScrollView {
                LazyVStack(alignment: .leading, spacing: 0) {
                    if feed.cookingOnly { Text(feed.ruleWords).font(.inter(12.5)).foregroundStyle(Color.quiet).dashedBox() }
                    if feed.members.count == 1 { alone }
                    if today.isEmpty { Text("Nothing on the table yet today · yours could be the first").font(.inter(12.5)).foregroundStyle(Color.quiet).dashedBox() }
                    ForEach(today) { PostCard(dish: $0).id($0.id) }
                    if !today.isEmpty { caughtUp }
                    if !leftovers.isEmpty {
                        HStack(alignment: .firstTextBaseline, spacing: 8) {
                            Text("leftovers").font(.hand(30))
                            Text("from the last 3 days · still good").font(.inter(12)).foregroundStyle(Color.quiet)
                        }
                        .padding(.top, 16)
                        ForEach(leftovers) { PostCard(dish: $0).id($0.id) }
                    }
                }
                .padding(.horizontal, 16).padding(.bottom, 40)
            }
            .refreshable { await app.refreshQuietly() }
            .onChange(of: app.scrollTo, initial: true) { _, dish in
                guard let dish else { return }
                withAnimation { reader.scrollTo(dish, anchor: .top) }
                app.scrollTo = nil
            }
        }
        .safeAreaInset(edge: .bottom) { if let draft = app.unsent { Unsent(draft: draft) } }
    }

    private var alone: some View {
        VStack(spacing: 4) {
            Text("Next up: your friends' dishes").font(.inter(16, .medium))
            Text("Invite one friend and their food lands here.").font(.inter(12.5)).foregroundStyle(Color.quiet)
            InviteButton().padding(.top, 10)
        }
        .frame(maxWidth: .infinity).dashedBox()
    }

    private var caughtUp: some View {
        HStack(spacing: 12) {
            Color(hex: 0xEBEBEB).frame(height: 1)
            Text("You're all caught up").font(.inter(12)).foregroundStyle(Color.quiet).fixedSize()
            Color(hex: 0xEBEBEB).frame(height: 1)
        }
        .padding(.top, 30).padding(.bottom, 10)
    }

    private var unreachable: some View {
        VStack(spacing: 20) {
            Spacer()
            Text("Couldn't reach the kitchen").font(.inter(22, .medium))
            Button("Try again") { app.busyWith { try await app.refresh() } }.buttonStyle(.ink)
            Spacer()
        }
        .padding(.horizontal, 40)
    }
}

private struct Unsent: View {
    @Environment(AppState.self) private var app
    let draft: ReviewDraft

    var body: some View {
        HStack {
            Text("Your review didn't send.").font(.inter(13))
            Spacer()
            Button("Try again") { app.send(draft) }.font(.inter(13, .medium)).underline()
        }
        .padding(14).background(.white).overlay(alignment: .top) { Color.line.frame(height: 1) }
    }
}

extension View {
    func dashedBox() -> some View {
        frame(maxWidth: .infinity).multilineTextAlignment(.center).padding(14)
            .overlay { RoundedRectangle(cornerRadius: 14).strokeBorder(Color(hex: 0xD0D0D0), style: StrokeStyle(lineWidth: 1.2, dash: [5, 4])) }
            .padding(.top, 14)
    }
}
