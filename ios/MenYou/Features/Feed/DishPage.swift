import SwiftUI

struct DishPage: View {
    @Environment(AppState.self) private var app
    @Environment(\.colorScheme) private var scheme
    let dish: Dish
    let cloth: UInt32
    let room: Room
    @State private var lifted: Setting?
    @State private var box = StageBox()
    private static let side = Room.side

    var body: some View {
        ZStack(alignment: .topLeading) {
            PlateStageView(dish: dish, stains: dish.stains(for: app, cloth: cloth, dark: scheme == .dark), room: room, box: box)
                .frame(width: room.size.width, height: PlateStage.size.height * room.unit).position(room.middle)
            TableSetting(dish: dish, room: room) { app.hush(); lifted = $0; app.lookingClose = true }
            header.padding(.top, room.top + 54)
            if let card = app.card, card.dish == dish.id {
                TimeCard(result: card).padding(.leading, Self.side).padding(.trailing, Self.side).padding(.bottom, 116)
                    .frame(maxHeight: .infinity, alignment: .bottom).onTapGesture { app.putCardAway() }.zIndex(1)
            }
            GiantName(name: dish.name, width: room.nameWide)
                .padding(.leading, Self.side).padding(.bottom, Room.nameUp)
                .frame(maxHeight: .infinity, alignment: .bottom).allowsHitTesting(false).opacity(isTimed ? 0 : 1)
            CastView(box: box).frame(width: room.size.width, height: PlateStage.size.height * room.unit).position(room.middle).zIndex(app.chomping == dish.id ? 2 : 0)
            foot.padding(.bottom, 112).frame(maxHeight: .infinity, alignment: .bottom).opacity(isTimed ? 0 : 1).allowsHitTesting(!isTimed)
            Unsent(dish: dish).padding(.horizontal, Self.side).padding(.top, room.top + 100)
            if let lifted { Closer(dish: dish, thing: lifted, room: room) { self.lifted = nil; app.lookingClose = false } }
        }
        .frame(width: room.size.width, height: room.size.height)
    }

    private var isTimed: Bool { app.card?.dish == dish.id }

    private var header: some View {
        HStack(spacing: 10) {
            ChefHead(face: app.face(dish.who), size: 38).opacity(app.hostOut == dish.id ? 0 : 1)
            VStack(alignment: .leading, spacing: 1) {
                Text(app.name(of: dish.who)).font(.archivo(15, 700)).lineLimit(1)
                Text(dish.clock).font(.archivo(13)).opacity(0.8)
            }
            .accessibilityElement(children: .combine)
            MoreButton(thing: .dish(dish))
        }
        .padding(.leading, 20).padding(.trailing, 76)
    }

    private var foot: some View {
        HStack(alignment: .center, spacing: 8) {
            VStack(alignment: .leading, spacing: 2) {
                if dish.homemade, dish.place == nil { Text("homemade").font(.archivo(15, 700)) }
                Text(dish.tally(for: app.feed) { app.room.hasHeard(dish.cleanLine(of: $0)) }).font(.archivo(15)).opacity(0.85)
            }
            .lineLimit(3).minimumScaleFactor(0.8)
            Spacer(minLength: 0)
            Acts(dish: dish, box: box)
        }
        .padding(.leading, 20).padding(.trailing, 14)
    }
}

extension Dish {
    private static let linesKept = 3

    func cleanLine(of heat: Heat) -> String { "clean:" + id + (heat.group.map { ":" + $0 } ?? "") }

    private func score(of heat: Heat, in feed: Feed?, told: Bool) -> String {
        let group = feed?.name(of: heat), ate = isDrink ? "sipped" : "ate", friends = heat.tableFor.filter { friend in feed?.members.contains { $0.id == friend } != false }
        let score = !heat.clean || !told && heat.cleanIn != nil ? "\(max(heat.ate ?? 0, friends.filter(bites.contains).count)) of \(heat.size ?? friends.count) \(ate)"
            : heat.cleanIn.map { (group == nil ? isDrink ? "finished in " : "eaten in " : "") + $0.spoken } ?? (group == nil ? fare.allGone : isDrink ? "all gone" : "clean plate")
        return group.map { "\($0): \(score)" } ?? score
    }

    private func crowd(of others: Int, in feed: Feed) -> String {
        let known = bites.compactMap { who in who == feed.me ? "you" : feed.members.first { $0.id == who }?.name }, cook = feed.members.first { $0.id == who }?.name ?? ""
        return (known + ["\(others) of \(cook)'s friends"]).formatted(.list(type: .and)) + (isDrink ? " sipped" : " ate")
    }

    func tally(for feed: Feed?, told: (Heat) -> Bool = { _ in true }) -> String {
        let n = bites.count, mine = who == feed?.me, heats = tables.filter { $0.clean || !$0.tableFor.isEmpty }
        if !heats.isEmpty { return heats.prefix(Self.linesKept).map { score(of: $0, in: feed, told: told($0)) }.joined(separator: "\n") }
        if feed?.isClean(self) == true { return fare.allGone }
        if let feed, let othersAte, othersAte > 0 { return crowd(of: othersAte, in: feed) }
        if n == 0 { return mine ? "no \(fare.bite)s yet" : "first \(fare.bite)'s yours" }
        return mine ? "\(n) friend\(n == 1 ? "" : "s") \(fare.bitten)" : "\(n) \(fare.bite)\(n == 1 ? "" : "s")"
    }
}

struct Acts: View {
    @Environment(AppState.self) private var app
    let dish: Dish
    let box: StageBox

    private var mine: Bool { dish.who == app.feed?.me }
    private var spoke: Bool { dish.reviews.contains { $0.who == app.feed?.me } }
    private var playing: Bool { app.room.talking == dish.id }

    var body: some View {
        HStack(spacing: 2) {
            if !mine {
                button(.talk, spoke ? "Say it again" : "Say something") { app.openReview(dish) }
                    .modifier(FullMouth(on: app.mouthFull == dish.id))
            }
            ChompMark(dish: dish, box: box)
            if !dish.reviews.isEmpty || dish.story != nil { button(playing ? .stop : .play, playing ? "Stop" : "Hear everyone") { app.room.stage(dish.id)?.hearEveryone() } }
        }
        .buttonStyle(.plain)
        .padding(.horizontal, 8).padding(.vertical, 4)
        .background(Color.paper.opacity(0.42), in: .capsule)
        .overlay { Capsule().strokeBorder(.white.opacity(scheme == .dark ? 0.14 : 0.5), lineWidth: 1) }
    }

    @Environment(\.colorScheme) private var scheme

    private func button(_ icon: Icon, _ name: String, _ tap: @escaping () -> Void) -> some View {
        Button(action: tap) { icon.frame(width: 24, height: 24).frame(width: 50, height: 50).contentShape(.circle) }.accessibilityLabel(name)
    }
}

private struct FullMouth: ViewModifier {
    @Environment(\.accessibilityReduceMotion) private var still
    let on: Bool

    func body(content: Content) -> some View {
        content.foregroundStyle(on ? Color.pen : .ink).background(on ? Color.mango : .clear, in: .circle)
            .phaseAnimator(on && !still ? [false, true] : [false]) { bubble, up in bubble.scaleEffect(up ? 1.14 : 1).rotationEffect(.degrees(up ? -8 : 0)) } animation: { _ in .easeInOut(duration: 0.5) }
    }
}
