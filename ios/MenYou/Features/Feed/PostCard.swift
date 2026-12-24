import SwiftUI

struct PostCard: View {
    @Environment(AppState.self) private var app
    let dish: Dish
    @State private var asking = false

    private var mine: Bool { dish.who == app.feed?.me }
    private var playing: Bool { app.playing?.dish == dish.id }

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            header
            DishStage(dish: dish)
            HStack(alignment: .firstTextBaseline) {
                Text(dish.name).font(.inter(18, .medium))
                Spacer()
                SourceTag(source: dish.source)
            }
            .padding(.top, 12)
            reviews
            if mine {
                if dish.stickers != nil, app.feed?.isClean(dish) != true { Button(dish.stickers?.isEmpty == false ? "Change stickers" : "Add stickers") { app.sheet = .stickers(dish) }.buttonStyle(.quiet).padding(.top, 8) }
                if dish.reviews.isEmpty { Text("Your dish is on friends' feeds · waiting for the first review").font(.inter(12.5)).foregroundStyle(Color.quiet).dashedBox() }
            } else {
                ReviewBar(dish: dish).padding(.top, 8)
            }
            Unsent(dish: dish)
            Threads(dish: dish).padding(.top, 4)
        }
        .confirmationDialog(mine ? "Delete this dish and its reviews?" : "Report this dish? It's hidden for you, and Kori will see it.", isPresented: $asking, titleVisibility: .visible) {
            Button(mine ? "Delete this dish" : "Report this dish", role: .destructive) { app.remove(dish) }
        }
    }

    private var header: some View {
        HStack(spacing: 10) {
            PokeableHead(who: dish.who, size: 34)
            VStack(alignment: .leading, spacing: 2) {
                Text(app.name(of: dish.who)).font(.inter(15, .medium)).lineLimit(1)
                Text(dish.ago).font(.inter(11.5)).foregroundStyle(Color.quiet)
            }
            Spacer()
            Button { asking = true } label: { Image("icon-more").foregroundStyle(Color.faint).frame(width: 44, height: 44).contentShape(.rect) }
                .accessibilityLabel(mine ? "Delete this dish" : "Report this dish")
        }
        .padding(.top, 20).padding(.bottom, 10)
    }

    private var tally: String {
        let reviews = dish.reviews.count, bites = dish.bites.count
        if app.feed?.isClean(dish) == true { return "Clean plate · everyone chomped" }
        let parts = [bites > 0 ? "\(bites) chomp\(bites == 1 ? "" : "s")" : nil, reviews > 0 ? "\(reviews) review\(reviews == 1 ? "" : "s")" : nil].compactMap { $0 }
        return parts.isEmpty ? mine ? "No reviews yet" : "Be the first to chomp" : parts.joined(separator: " · ")
    }

    private var reviews: some View {
        HStack(spacing: 10) {
            Text(tally).font(.inter(12.5)).foregroundStyle(Color.soft)
            Spacer()
            if !dish.reviews.isEmpty {
                Button { playing ? app.hush() : app.playAll(dish) } label: {
                    HStack(spacing: 5) {
                        if !playing { Image("icon-play").resizable().frame(width: 12, height: 12) }
                        Text(playing ? "Stop" : "Play all").font(.inter(12.5, .medium))
                    }
                    .padding(.horizontal, 11).frame(height: 26).overlay { Capsule().strokeBorder(Color.ink, lineWidth: 1.2) }
                    .frame(minHeight: 44).contentShape(.rect)
                }
            }
        }
        .frame(minHeight: 36).padding(.top, 2)
    }
}

struct DishStage: View {
    @Environment(AppState.self) private var app
    let dish: Dish
    @State private var foodBack = false

    private var playing: Playing? { app.playing?.dish == dish.id ? app.playing : nil }
    private var chomping: Chomping? { app.chomping?.dish == dish.id ? app.chomping : nil }
    private var mine: Bool { dish.who == app.feed?.me }
    private var finished: Bool { chomping == nil && app.feed?.isClean(dish) == true }
    private var clean: Bool { finished && !foodBack }

    var body: some View {
        Color.clear.aspectRatio(DishPicture.size.width / DishPicture.size.height, contentMode: .fit)
            .overlay {
                GeometryReader { space in
                    stage.scaleEffect(space.size.width / DishPicture.size.width, anchor: .topLeading)
                }
            }
            .clipShape(.rect(cornerRadius: 4))
            .contentShape(.rect)
            .onTapGesture(count: finished ? 1 : 2) {
                if finished { withAnimation(.easeInOut(duration: 0.3)) { foodBack.toggle() } } else if !mine { app.chomp(dish) }
            }
            .accessibilityActions { if finished { Button(foodBack ? "Clean the plate" : "Bring the food back") { foodBack.toggle() } } }
    }

    private var stage: some View {
        ZStack(alignment: .topLeading) {
            DishPicture(image: app.pantry.images[dish.photo], plate: dish.plateStyle, stickers: clean ? [] : dish.stickers ?? [], bites: dish.bites.indices.map(biteOnFood), clean: clean, peeking: AnyView(Crowd(dish: dish, talker: playing?.who, behind: clean || dish.isCutout && !dish.plateStyle.hidesTheCrowd)))
            if mine, !clean { Munchers(dish: dish) { who in biteOnCard(dish.bites.firstIndex(of: who) ?? 0) } }
            if let chomping { ChompingHead(chomping: chomping, face: app.face(chomping.who), bite: biteOnCard(chomping.slot)) }
            if let playing {
                ChefHead(face: app.face(playing.who), size: 90, mouth: app.mouth)
                    .rotationEffect(.degrees(6))
                    .id(playing.who)
                    .transition(.scale(scale: 0.4).combined(with: .opacity))
                    .position(x: 245, y: 150)
                if !playing.words.isEmpty { Bubble(text: playing.words).frame(width: 330).position(x: 179, y: 28) }
            }
        }
        .frame(width: DishPicture.size.width, height: DishPicture.size.height).dynamicTypeSize(.large)
        .animation(.spring(duration: 0.4, bounce: 0.4), value: app.playing?.who)
    }

    private var outline: FoodOutline { app.pantry.outlines[dish.photo] ?? .rough }

    private func biteOnFood(_ slot: Int) -> Bite {
        dish.mark(slot, size: dish.bites.indices.contains(slot) ? dish.bite(by: dish.bites[slot]) : chomping?.size ?? .chomp, on: outline)
    }

    private func biteOnCard(_ slot: Int) -> Bite {
        let bite = biteOnFood(slot)
        guard dish.isCutout else { return bite }
        let half = DishPicture.foodSize / 2, turn = CGAffineTransform(translationX: DishPicture.size.width / 2, y: DishPicture.size.height / 2).rotated(by: -6 * .pi / 180).translatedBy(x: -half, y: -half)
        return Bite(spot: bite.spot.applying(turn), side: bite.side, along: 0, radius: 16)
    }
}

private struct Crowd: View {
    @Environment(AppState.self) private var app
    let dish: Dish
    let talker: String?
    let behind: Bool
    @Environment(\.accessibilityReduceMotion) private var still
    private static let from = 3
    private static let plateSeats = [(56.0, 24.0, -24.0), (240, 20, 22), (36, 226, -16), (262, 224, 16)]
    private static let photoSeats = [(40.0, 246.0, -6.0), (150, 250, 4), (252, 246, 8), (98, 252, -4)]

    var body: some View {
        let guests = dish.reviews.filter { dish.who != app.feed?.me || !dish.munching.contains($0.who) }
        if guests.count >= Self.from {
            let seats = behind ? Self.plateSeats : Self.photoSeats
            TimelineView(.animation(paused: still)) { clock in
                let now = clock.date.timeIntervalSinceReferenceDate
                ZStack(alignment: .topLeading) {
                    ForEach(Array(guests.prefix(4).enumerated()), id: \.element.who) { i, review in
                        let (x, y, lean) = seats[i], sway = sin((now + Double(i) * 0.7) * 2 * .pi / (talker == nil ? 2.8 : 0.7))
                        ChefHead(face: app.face(review.who), size: 58)
                            .rotationEffect(.degrees(lean + sway * 3)).scaleEffect(review.who == talker ? 0.01 : 1)
                            .offset(x: x, y: y + sway * 2)
                    }
                }
                .frame(width: DishPicture.size.width, height: DishPicture.size.height, alignment: .topLeading)
            }
        }
    }
}
