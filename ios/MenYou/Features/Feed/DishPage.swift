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
            Mess(stains: dish.stains(in: app.feed, sauce: app.pantry.outlines[dish.photo]?.sauce, cloth: cloth, dark: scheme == .dark), room: room)
            PlateStageView(dish: dish, room: room, box: box)
                .frame(width: room.size.width, height: PlateStage.size.height * room.unit).position(room.middle)
            TableSetting(dish: dish, room: room) { app.hush(); lifted = $0; app.lookingClose = true }
            header.padding(.top, room.top + 54)
            GiantName(name: dish.name, width: room.nameWide)
                .padding(.leading, Self.side).padding(.bottom, Room.nameUp)
                .frame(maxHeight: .infinity, alignment: .bottom).allowsHitTesting(false)
            CastView(box: box).frame(width: room.size.width, height: PlateStage.size.height * room.unit).position(room.middle)
            foot.padding(.bottom, 112).frame(maxHeight: .infinity, alignment: .bottom)
            Unsent(dish: dish).padding(.horizontal, Self.side).padding(.top, room.top + 100)
            if let lifted { Closer(dish: dish, thing: lifted, room: room) { self.lifted = nil; app.lookingClose = false } }
        }
        .frame(width: room.size.width, height: room.size.height)
    }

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
                Text(dish.tally(for: app.feed)).font(.archivo(15)).opacity(0.85)
            }
            .lineLimit(2).minimumScaleFactor(0.8)
            Spacer(minLength: 0)
            Acts(dish: dish)
        }
        .padding(.leading, 20).padding(.trailing, 14)
    }
}

extension Dish {
    func tally(for feed: Feed?) -> String {
        let n = bites.count, mine = who == feed?.me
        if feed?.isClean(self) == true { return "clean plate · everyone chomped" }
        if n == 0 { return mine ? "no chomps yet" : "first chomp's yours" }
        return mine ? "\(n) friend\(n == 1 ? "" : "s") chomped" : "\(n) chomp\(n == 1 ? "" : "s")"
    }

    func stains(in feed: Feed?, sauce: UInt32?, cloth: UInt32, dark: Bool) -> [Stain] {
        guard let feed, let sauce = sauce ?? (isCutout ? nil : FoodOutline.gravy) else { return [] }
        return bites.enumerated().map { Stain(dish: id, slot: $0.offset, kind: feed.mess(of: $0.element), size: bite(by: $0.element).scale, sauce: sauce, cloth: cloth, dark: dark) }
    }
}

struct Acts: View {
    @Environment(AppState.self) private var app
    let dish: Dish

    private var mine: Bool { dish.who == app.feed?.me }
    private var spoke: Bool { dish.reviews.contains { $0.who == app.feed?.me } }
    private var playing: Bool { app.room.talking == dish.id }

    var body: some View {
        HStack(spacing: 2) {
            if !mine {
                button(.mic, spoke ? "Say it again" : "Say something") { app.openReview(dish) }
                    .modifier(FullMouth(on: app.mouthFull == dish.id))
            }
            ChompMark(dish: dish)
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
            .phaseAnimator(on && !still ? [false, true] : [false]) { mic, up in mic.scaleEffect(up ? 1.14 : 1).rotationEffect(.degrees(up ? -8 : 0)) } animation: { _ in .easeInOut(duration: 0.5) }
    }
}
