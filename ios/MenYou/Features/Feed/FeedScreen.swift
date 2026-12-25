import SwiftUI

struct FeedScreen: View {
    @Environment(AppState.self) private var app
    @Environment(\.colorScheme) private var scheme
    @Environment(\.displayScale) private var sharpness
    private static let settles = Duration.milliseconds(320), reach = 2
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
                if feed.dishes.isEmpty { EmptyTable(alone: feed.members.count == 1, cloth: feed.cloth(of: feed.me)).frame(width: room.size.width, height: room.size.height) }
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
            if !Task.isCancelled { await app.platePictures.draw(feed.dishes, for: app, dark: scheme == .dark) }
            if !Task.isCancelled { await app.platePictures.setPlaces(for: feed.dishes, in: room, for: app, dark: scheme == .dark, sharpness: sharpness) }
        }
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
            Text("menyou").font(Font(Archivo.cut(30, weight: 900))).italic().tracking(-2.1).fixedSize()
            Spacer()
            Text(app.feed?.group ?? "").font(.archivo(13)).lineLimit(1)
        }
        .padding(.leading, 18).padding(.trailing, 74).padding(.top, room.top + 5).padding(.bottom, 12)
        .background { if app.wholeTable { LinearGradient(stops: [.init(color: .paper, location: 0.84), .init(color: .paper.opacity(0), location: 1)], startPoint: .top, endPoint: .bottom) } }
        .allowsHitTesting(false)
        .overlay(alignment: .topTrailing) { PullCord().frame(width: PullCord.size.width, height: PullCord.size.height).offset(x: PullCord.past) }
    }
}

private struct EmptyTable: View {
    let alone: Bool
    let cloth: UInt32

    var body: some View {
        Cloth(color: cloth).overlay {
            VStack(alignment: .leading, spacing: 14) {
                GiantName(name: alone ? "Next up: your friends' dishes" : "Nothing on the table yet", width: 330)
                Text(alone ? "Invite one friend and their food lands here." : "Yours could be the first.").font(.archivo(16))
                if alone { InviteButton().padding(.top, 10) }
            }
            .frame(width: 330, alignment: .leading)
        }
    }
}

private struct NoKitchen: View {
    @Environment(AppState.self) private var app

    var body: some View {
        VStack(spacing: 20) {
            Spacer()
            Text("Couldn't reach the kitchen").font(.archivo(22, 700))
            Button("Try again") { app.busyWith { try await app.refresh() } }.buttonStyle(.ink)
            Spacer()
        }
        .padding(.horizontal, 40)
    }
}
