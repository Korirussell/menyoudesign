import SwiftUI

struct FeedScreen: View {
    @Environment(AppState.self) private var app
    @Environment(\.colorScheme) private var scheme
    @Environment(\.displayScale) private var sharpness
    private static let settles = Duration.milliseconds(320), reach = 2, nearTheEnd = 6
    @State private var settled = 0

    var body: some View {
        GeometryReader { space in
            let room = Room(size: CGSize(width: space.size.width, height: space.size.height + space.safeAreaInsets.top + space.safeAreaInsets.bottom), top: space.safeAreaInsets.top)
            ZStack(alignment: .top) {
                if let feed = app.feed {
                    pages(feed, room)
                    if app.wholeTable || app.platePictures.isLaid { WholeTable(open: app.wholeTable, dishes: feed.dishes, front: app.front, room: room) { app.front = $0 } }
                } else { NoKitchen() }
                top(room)
            }
            .ignoresSafeArea()
            .simultaneousGesture(MagnifyGesture().onChanged { if $0.magnification < WholeTable.pinched, app.feed?.dishes.isEmpty == false, !app.wholeTable { app.hush(); app.wholeTable = true } })
        }
        .statusBarHidden(false)
    }

    private func pages(_ feed: Feed, _ room: Room) -> some View {
        @Bindable var app = app
        let now = feed.dishes.firstIndex { $0.id == app.front } ?? 0
        return ScrollView {
            LazyVStack(spacing: 0) {
                if feed.dishes.isEmpty { EmptyTable(alone: feed.friends?.isEmpty ?? (feed.members.count == 1), cloth: feed.cloth(of: feed.me)).frame(width: room.size.width, height: room.size.height) }
                ForEach(Array(feed.dishes.enumerated()), id: \.element.id) { i, dish in
                    let cloth = feed.cloth(of: dish.who)
                    Cloth(color: cloth)
                        .overlay { if i == now || abs(i - settled) <= Self.reach { DishPage(dish: dish, cloth: cloth, room: room) } }
                        .frame(width: room.size.width, height: room.size.height).clipped()
                }
            }
            .scrollTargetLayout()
        }
        .scrollTargetBehavior(.paging)
        .scrollPosition(id: $app.front)
        .scrollIndicators(.hidden)
        .task(id: now) {
            if now != settled {
                try? await Task.sleep(for: Self.settles)
                if abs(now - settled) < Self.reach { await app.room.waitForStillness() }
            }
            if !Task.isCancelled { settled = now }
        }
        .task(id: "\(feed.dishes.map { $0.id + "\($0.bites.count)" })\(app.pantry.images.count)\(app.pantry.outlines.count)\(scheme)") {
            try? await Task.sleep(for: Self.settles)
            if !Task.isCancelled { await app.platePictures.draw(feed.dishes, for: app) }
            if !Task.isCancelled { await app.platePictures.setPlaces(for: feed.dishes, in: room, for: app, dark: scheme == .dark, sharpness: sharpness) }
        }
        .task(id: "\(now > feed.dishes.count - Self.nearTheEnd || app.wholeTable) \(feed.dishes.count)") { if now > feed.dishes.count - Self.nearTheEnd || app.wholeTable { await app.turnThePage() } }
        .refreshable { await app.refreshQuietly() }
        .scrollDisabled(app.wholeTable)
        .accessibilityHidden(app.wholeTable)
        .onChange(of: app.scrollTo, initial: true) { _, dish in
            guard let dish else { return }
            app.wholeTable = false
            withAnimation { app.front = dish }
            app.scrollTo = nil
        }
    }

    private func top(_ room: Room) -> some View {
        HStack(alignment: .firstTextBaseline) {
            Wordmark(size: 30)
            Spacer()
            if app.feed?.isByFriends != true { Text(app.feed?.group ?? "").font(.archivo(13)).lineLimit(1) }
        }
        .padding(.leading, 18).padding(.trailing, 74).padding(.top, room.top + 5).padding(.bottom, 12)
        .background { if app.wholeTable { LinearGradient(stops: [.init(color: .paper, location: 0.84), .init(color: .paper.opacity(0), location: 1)], startPoint: .top, endPoint: .bottom) } }
        .allowsHitTesting(false)
        .overlay(alignment: .topTrailing) { if app.feed?.isByFriends == true { FriendsDoor().padding(.trailing, 78).padding(.top, room.top) } }
        .overlay(alignment: .topTrailing) { PullCord().frame(width: PullCord.size.width, height: PullCord.size.height).offset(x: PullCord.past) }
    }
}

private struct EmptyTable: View {
    @Environment(AppState.self) private var app
    let alone: Bool
    let cloth: UInt32

    private var byFriends: Bool { app.feed?.isByFriends == true }

    var body: some View {
        Cloth(color: cloth).overlay {
            VStack(alignment: .leading, spacing: 14) {
                GiantName(name: alone && byFriends ? "Nobody's eating yet" : alone ? "Next up: your friends' dishes" : "Nothing on the table yet", width: 330)
                Text(alone ? byFriends ? "Add a friend and their food shows up here. No code, no group needed." : "Invite one friend and their food lands here." : "Yours could be the first.").font(.archivo(16))
                if alone { if byFriends { Button("Find friends") { app.tab = .friends }.buttonStyle(.main).padding(.top, 10) } else { InviteButton().padding(.top, 10) } }
            }
            .frame(width: 330, alignment: .leading)
        }
    }
}

private struct NoKitchen: View {
    @Environment(AppState.self) private var app

    var body: some View {
        VStack(alignment: .leading, spacing: 24) {
            BigTitle(words: "Couldn't reach the kitchen")
            Button("Try again") { app.busyWith { try await app.refresh() } }.buttonStyle(.main)
        }
        .padding(.horizontal, 30).onCloth(Cloth.plain)
    }
}
