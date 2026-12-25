import SwiftUI

struct SundayScreen: View {
    @Environment(AppState.self) private var app
    let weeks: [Week]
    @State private var showsAwards = false
    @State private var at = 0

    private var next: Week? { weeks.dropFirst(at + 1).first }
    private func group(_ week: Week) -> String? { app.feed?.groups.flatMap { $0.count > 1 ? $0.first { $0.id == week.group }?.name : nil } }

    var body: some View {
        Group { if weeks.indices.contains(at) { page(weeks[at]).id(at) } }.foregroundStyle(Color.ink)
    }

    @ViewBuilder private func page(_ week: Week) -> some View {
        let awards = week.awards(for: app), after = next.flatMap(group).map { "Next: \($0)" } ?? "Done"
        if let gold = week.gold, !showsAwards {
            GoldReplay(gold: gold, group: group(week), next: awards.isEmpty ? after : "More awards") { if awards.isEmpty { turn() } else { withAnimation { showsAwards = true } } }
        } else {
            Awards(title: week.gold == nil ? "this week" : "and also", group: group(week), awards: awards, next: after, close: turn) {
                close()
                app.wantsStats = true
                app.tab = .you
            }
        }
    }

    private func turn() {
        guard next != nil else { return close() }
        withAnimation { (at, showsAwards) = (at + 1, false) }
    }

    private func close() { app.watchingTheWeek = false }
}

private struct GoldReplay: View {
    @Environment(AppState.self) private var app
    @Environment(\.colorScheme) private var scheme
    let gold: Week.Plate
    let group: String?
    let next: String
    let go: () -> Void
    @State private var dish: Dish
    @State private var isOver = false
    @State private var box = StageBox()
    private static let quicker = 1.6, longest = 11.0, lower = 30.0, starts = Duration.milliseconds(1700), waitsForFood = 20

    init(gold: Week.Plate, group: String?, next: String, go: @escaping () -> Void) {
        (self.gold, self.group, self.next, self.go) = (gold, group, next, go)
        _dish = State(initialValue: gold.replay)
    }

    var body: some View {
        let cloth = app.feed?.cloth(of: gold.who) ?? Cloth.plain
        GeometryReader { space in
            let room = Room(size: CGSize(width: space.size.width, height: space.size.height + space.safeAreaInsets.top + space.safeAreaInsets.bottom), top: space.safeAreaInsets.top)
            ZStack(alignment: .topLeading) {
                Cloth(color: cloth)
                VStack(alignment: .leading, spacing: 6) {
                    if let group { Text(group).font(.archivo(17, 700)) }
                    GiantName(name: "golden plate of the week", width: 300)
                }.padding(.leading, Room.side).padding(.top, room.top + 10)
                Group {
                    PlateStageView(dish: dish, stains: dish.stains(for: app, cloth: cloth, dark: scheme == .dark), room: room, box: box) { withAnimation(.spring(duration: 0.45, bounce: 0.3)) { isOver = true } }
                    CastView(box: box).allowsHitTesting(false)
                }
                .frame(width: room.size.width, height: PlateStage.size.height * room.unit).position(x: room.middle.x, y: room.middle.y + Self.lower * room.unit)
                VStack(alignment: .leading, spacing: 18) {
                    if isOver {
                        TimeCard(result: TimeCard.Result(dish: dish.id, seconds: gold.seconds, isGold: true, small: "\(gold.name.isEmpty ? "" : gold.name + ", ")\(dish.isDrink ? "finished" : "eaten") in", more: cooked + "Nobody has beaten it all week."))
                    } else { GiantName(name: gold.name, width: room.nameWide) }
                    if isOver { Button(next, action: go).buttonStyle(.main) } else { Button("Skip", action: go).buttonStyle(.clear) }
                }
                .padding(.horizontal, Room.side).padding(.bottom, 34).frame(maxHeight: .infinity, alignment: .bottom)
            }
            .ignoresSafeArea()
        }
        .task { await play() }
    }

    private var cooked: String {
        if gold.who == app.feed?.me { return "You \(dish.isDrink ? "made" : "cooked") it. " }
        return app.member(gold.who).map { "\($0.name) \(dish.isDrink ? "made" : "cooked") it. " } ?? ""
    }

    private func play() async {
        for _ in 0..<Self.waitsForFood where app.pantry.images[gold.photo] == nil { try? await Task.sleep(for: .milliseconds(250)) }
        try? await Task.sleep(for: Self.starts)
        let bites = (gold.bites ?? []).sorted { $0.after < $1.after }, rate = max(Self.quicker, (bites.last?.after ?? 0) / Self.longest)
        var passed = 0.0
        for bite in bites {
            try? await Task.sleep(for: .seconds(max(0, bite.after - passed) / rate))
            guard !Task.isCancelled else { return }
            passed = bite.after
            dish.biteSizes?[bite.who] = bite.size
            dish.bites.append(bite.who)
        }
        dish.clean = true
        dish.cleanIn = gold.seconds
    }
}

private extension Week.Plate {
    var replay: Dish {
        var dish = Dish(id: "replay-" + self.dish, who: who, name: name, photo: photo, at: Date.now.ISO8601Format(), source: .cooked, daysAgo: 0, bites: [], biteSizes: [:], plate: "porcelain", stickers: [], reviews: [], story: nil, serving: serving, setting: [])
        dish.tableFor = bites?.map(\.who) ?? []
        dish.clean = false
        return dish
    }
}

private struct Awards: View {
    @Environment(AppState.self) private var app
    @Environment(\.accessibilityReduceMotion) private var still
    let title: String
    let group: String?
    let awards: [Award]
    let next: String
    let close, seeStats: () -> Void
    @State private var shown = 0

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 12) {
                if let group { Text(group).font(.archivo(17, 700)).padding(.top, 24) }
                BigTitle(words: title).padding(.top, group == nil ? 24 : 0).padding(.bottom, 18)
                ForEach(Array(awards.enumerated()), id: \.element.id) { i, award in
                    card(award).opacity(i < shown ? 1 : 0).offset(y: i < shown || still ? 0 : 50).rotationEffect(.degrees(i < shown || still ? 0 : 3))
                }
            }
            .padding(.horizontal, Room.side).padding(.bottom, 20)
        }
        .scrollIndicators(.hidden)
        .safeAreaInset(edge: .bottom) {
            VStack(spacing: 6) {
                Button(next, action: close).buttonStyle(.main)
                Button("See your own stats", action: seeStats).buttonStyle(.clear)
            }
            .padding(.horizontal, Room.side).padding(.bottom, 8)
        }
        .clothBehindClock(Cloth.gold).onCloth(Cloth.gold)
        .task {
            for i in awards.indices {
                try? await Task.sleep(for: .milliseconds(420))
                withAnimation(.spring(duration: 0.45, bounce: 0.4)) { shown = i + 1 }
                app.speaker.effect(Effects.pop)
            }
        }
    }

    private func card(_ award: Award) -> some View {
        HStack(spacing: 18) {
            ChefHead(face: app.face(award.who), size: 76).padding(.top, 14)
            VStack(alignment: .leading, spacing: 7) {
                Text(award.title.loose).font(Font(Archivo.giant(31))).tracking(-1.6).lineLimit(1).minimumScaleFactor(0.7).accessibilityLabel(award.title)
                Text(award.why).font(.archivo(16, 600)).fixedSize(horizontal: false, vertical: true)
            }
            Spacer(minLength: 0)
        }
        .padding(.horizontal, 18).padding(.vertical, 14).frame(minHeight: 142)
        .background { Cloth(color: app.feed?.cloth(of: award.who) ?? Cloth.plain).clipShape(.rect(cornerRadius: 32)) }
        .overlay { RoundedRectangle(cornerRadius: 32).strokeBorder(Color.ink, lineWidth: 1.6) }
        .accessibilityElement(children: .combine)
    }
}
