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
            CastView(box: box).frame(width: room.size.width, height: PlateStage.size.height * room.unit).position(room.middle)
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
                Text(dish.clock + (dish.homemade && dish.place == nil ? " · homemade" : "")).font(.archivo(13)).opacity(0.8)
            }
            .accessibilityElement(children: .combine)
            MoreButton(thing: .dish(dish))
        }
        .padding(.leading, 20).padding(.trailing, 76)
    }

    private var foot: some View {
        VStack(alignment: .leading, spacing: 0) {
            Acts(dish: dish)
            NewestWords(dish: dish).padding(.leading, 7).frame(height: 36)
        }
        .padding(.leading, 13).padding(.trailing, 14)
    }
}

extension Dish {
    private static let linesKept = 3

    func cleanLine(of heat: Heat) -> String { "clean:" + id + (heat.group.map { ":" + $0 } ?? "") }

    private func score(of heat: Heat, in feed: Feed?, told: Bool, short: Bool) -> String {
        let group = feed?.name(of: heat), ate = short ? "" : isDrink ? " sipped" : " ate", friends = heat.tableFor.filter { friend in feed?.members.contains { $0.id == friend } != false }
        let score = !heat.clean || !told && heat.cleanIn != nil ? "\(max(heat.ate ?? 0, friends.filter(bites.contains).count)) of \(heat.size ?? friends.count)\(ate)"
            : heat.cleanIn.map { (group == nil ? isDrink ? "finished in " : "eaten in " : "") + $0.spoken } ?? (group == nil ? fare.allGone : isDrink ? "all gone" : "clean plate")
        return group.map { "\($0): \(score)" } ?? score
    }

    private func crowd(of others: Int, in feed: Feed) -> String {
        let known = bites.compactMap { who in who == feed.me ? "you" : feed.members.first { $0.id == who }?.name }, cook = feed.members.first { $0.id == who }?.name ?? ""
        return (known + ["\(others) of \(cook)'s friends"]).formatted(.list(type: .and)) + (isDrink ? " sipped" : " ate")
    }

    func tally(for feed: Feed?, short: Bool = false, told: (Heat) -> Bool = { _ in true }) -> String {
        let n = bites.count, mine = who == feed?.me, heats = tables.filter { $0.clean || !$0.tableFor.isEmpty }
        if !heats.isEmpty { return heats.prefix(Self.linesKept).map { score(of: $0, in: feed, told: told($0), short: short) }.joined(separator: "\n") }
        if feed?.isClean(self) == true { return fare.allGone }
        if let feed, let othersAte, othersAte > 0 { return crowd(of: othersAte, in: feed) }
        if n == 0 { return mine ? "no \(fare.bite)s yet" : "first \(fare.bite)'s yours" }
        if short { return "\(n)" }
        return mine ? "\(n) friend\(n == 1 ? "" : "s") \(fare.bitten)" : "\(n) \(fare.bite)\(n == 1 ? "" : "s")"
    }
}

struct Acts: View {
    @Environment(AppState.self) private var app
    let dish: Dish

    private var spoke: Bool { dish.lines.contains { $0.who == app.feed?.me } }
    private var playing: Bool { app.room.talking == dish.id }
    private var comments: String { (dish.lines.isEmpty ? "no comments yet" : "\(dish.lines.count) comment\(dish.lines.count == 1 ? "" : "s")") + (spoke ? ", you said something" : "") }

    var body: some View {
        HStack(spacing: 0) {
            ChompMark(dish: dish)
            Text(tally(short: true)).font(.archivo(15, 600)).lineLimit(3).minimumScaleFactor(0.75).fixedSize(horizontal: false, vertical: true)
                .accessibilityLabel(tally(short: false)).padding(.trailing, 6)
            Button { app.readWords(of: dish) } label: {
                HStack(spacing: 0) {
                    Icon.talk.frame(width: 26, height: 26).frame(width: 38, height: 44)
                    if !dish.lines.isEmpty { Text("\(dish.lines.count)").font(.archivo(15, 600)).monospacedDigit() }
                }
                .padding(.trailing, 10).contentShape(.rect)
            }
            .accessibilityLabel(comments).accessibilityIdentifier("comments")
            .background(alignment: .leading) { MouthFull(on: app.mouthFull == dish.id).frame(width: 38, height: 38) }
            Spacer(minLength: 0)
            if !dish.reviews.isEmpty || dish.story != nil {
                Button { app.room.stage(dish.id)?.hearEveryone() } label: { (playing ? Icon.stop : .play).frame(width: 26, height: 26).frame(width: 44, height: 44).contentShape(.circle) }.accessibilityLabel(playing ? "Stop" : "Hear everyone")
            }
        }
        .buttonStyle(Tapped()).frame(height: 44)
    }

    private func tally(short: Bool) -> String { dish.tally(for: app.feed, short: short) { app.room.hasHeard(dish.cleanLine(of: $0)) } }
}

private struct MouthFull: View {
    @Environment(\.accessibilityReduceMotion) private var still
    let on: Bool

    var body: some View {
        if on {
            Circle().fill(Color.mango)
                .phaseAnimator(still ? [false] : [false, true]) { circle, up in circle.scaleEffect(up ? 1.18 : 1) } animation: { _ in .easeInOut(duration: 0.5) }
        }
    }
}

struct Tapped: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View { Label(label: configuration.label, isPressed: configuration.isPressed) }

    private struct Label<Words: View>: View {
        let label: Words
        let isPressed: Bool
        @State private var dimmed = false

        var body: some View { label.opacity(dimmed ? 0.5 : 1).onChange(of: isPressed) { _, now in dimmed = now } }
    }
}
