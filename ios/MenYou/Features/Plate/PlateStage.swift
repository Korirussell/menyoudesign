import SwiftUI

@MainActor
final class PlateStage: UIView {
    nonisolated static let size = CGSize(width: 390, height: 400), middle = CGPoint(x: 195, y: 198)
    nonisolated static let munching = 1.2, mouthAt = 0.3
    nonisolated static let alone = 1.16, withThings = 0.94
    private static let plateGrown = 300.0 / 256, stickerGrown = 300.0 / 256, plateSharpness = 3.6
    private static var plates: [PlateStyle: CGImage] = [:], stickers: [String: CGImage] = [:]

    enum Phase { case munch, cough, look }
    var dish: Dish
    let app: AppState
    let scale: Double
    var phase = Phase.munch, isTalking = false, fresh = false, shined = false, foodIsBack = false
    var eating: Set<String> = [], flying: Set<String> = []
    var script: Task<Void, Never>?, hostAway: Task<Void, Never>?
    var saying: (speech: Speech, head: Head, began: Double?)?
    let bubble = SpeechBubble()
    let world = StillLayer(), people = StillLayer(), cast = Cast()
    let food: Food
    let crumbs = Crumbs(middle: PlateStage.middle), cloth = StainedCloth(), straws = Straws()
    var turn = 0, isReplay = false, replayed = {}
    var heads: [String: Head] = [:]
    let clean = StillLayer(), garnish = StillLayer()
    let plate = StillLayer()
    private var garnished: [Sticker] = []
    private var worn: [String: UIImage?] = [:]
    private var served: UIImage?, poured: UInt32?
    private let sharpness: Double

    var me: String { app.feed?.me ?? "" }
    var screenHeight: Double { Double(window?.bounds.height ?? 1) }
    var offCentre: Double? {
        guard let window else { return nil }
        return (convert(CGPoint(x: bounds.midX, y: bounds.midY), to: window).y - middleOnScreen) / window.bounds.height
    }
    let room: Room
    private var middleOnScreen: Double { room.middle.y }
    private var seats: [String: Seat] = [:], seatedFor: [String]?

    init(dish: Dish, app: AppState, room: Room, sharpness: Double) {
        self.dish = dish
        self.app = app
        self.room = room
        scale = room.scale(for: dish)
        self.sharpness = sharpness * scale
        food = Food(fills: dish.plateStyle == .photo, middle: Self.middle, sharpness: sharpness * scale)
        super.init(frame: CGRect(origin: .zero, size: Self.size))
        for part in [world, people] {
            part.bounds.size = Self.size
            part.setAffineTransform(CGAffineTransform(scaleX: scale, y: scale))
            part.anchorPoint = CGPoint(x: Self.middle.x / Self.size.width, y: Self.middle.y / Self.size.height)
        }
        layer.addSublayer(cloth.layer)
        layer.addSublayer(world)
        cast.stage = self
        cast.layer.addSublayer(people)
        setPlate()
        crumbs.plate.zPosition = 3
        food.layer.zPosition = 4
        garnish.zPosition = 4.5
        clean.zPosition = 5
        clean.opacity = 0
        crumbs.air.zPosition = 9
        for part in [plate, crumbs.plate, food.layer, garnish, clean] { world.addSublayer(part) }
        people.addSublayer(crumbs.air)
        straws.layer.zPosition = 13
        people.addSublayer(straws.layer)
        crumbs.scatter(dish.isDrink ? min(8, dish.bites.count * 2) : min(34, dish.bites.count * 7), seed: dish.id)
        cast.addSubview(bubble)
        listen()
    }

    required init?(coder: NSCoder) { fatalError() }

    override func didMoveToWindow() {
        super.didMoveToWindow()
        if window != nil { return app.room.seat(self) }
        if isTalking { app.speaker.stop() }
        script?.cancel()
        hostAway?.cancel()
        if app.hostOut == dish.id { app.hostOut = nil }
        if app.playing?.dish == dish.id { app.playing = nil }
        app.room.clear(self)
    }

    override func layoutSubviews() {
        super.layoutSubviews()
        world.position = CGPoint(x: bounds.midX, y: bounds.midY)
        cloth.layer.position = world.position
    }

    private func setPlate() {
        guard let made = Self.picture(of: dish.plateStyle) else { return }
        plate.contents = made.image
        plate.bounds.size = made.size
        plate.position = Self.middle
        plate.zPosition = 2
    }

    static func picture(of style: PlateStyle) -> (image: CGImage, size: CGSize)? {
        guard style != .photo else { return nil }
        if plates[style] == nil {
            let maker = ImageRenderer(content: PlateView(style: style).shadow(color: Color(hex: 0x280F00).opacity(0.22), radius: 5.5, y: 11).padding(44))
            maker.scale = plateSharpness
            plates[style] = maker.cgImage
        }
        return plates[style].map { ($0, CGSize(width: Double($0.width) / plateSharpness * plateGrown, height: Double($0.height) / plateSharpness * plateGrown)) }
    }

    func setGarnish(_ stickers: [Sticker]) {
        guard stickers != garnished else { return }
        garnished = stickers
        garnish.sublayers?.forEach { $0.removeFromSuperlayer() }
        for sticker in stickers where Sticker.all.contains(sticker.id) {
            if Self.stickers[sticker.id] == nil {
                let maker = ImageRenderer(content: StickerView(sticker: Sticker(id: sticker.id, x: 5, y: 5, turn: 0)).frame(width: 60, height: 60))
                maker.scale = 4
                Self.stickers[sticker.id] = maker.cgImage
            }
            let layer = StillLayer(), x = sticker.x + Sticker.size / 2 - DishPicture.size.width / 2, y = sticker.y + Sticker.size / 2 - DishPicture.size.height / 2
            layer.contents = Self.stickers[sticker.id]
            layer.bounds.size = CGSize(width: 60 * Self.stickerGrown, height: 60 * Self.stickerGrown)
            layer.position = CGPoint(x: Self.middle.x + x * Self.stickerGrown, y: Self.middle.y + y * Self.stickerGrown)
            layer.setAffineTransform(CGAffineTransform(rotationAngle: sticker.turn * .pi / 180))
            garnish.addSublayer(layer)
        }
    }

    func serve(_ now: Dish) {
        let before = dish, seated = !heads.isEmpty || !food.bites.isEmpty
        dish = now
        dress()
        if !seated {
            for who in dish.bites {
                food.eat(who, true, now: true)
                guard let head = heads[who], isTheirTurn(who) else { continue }
                head.jump(to: atBite(who))
                head.stack(5)
                cloth.eat(who, now: true)
                if dish.isDrink { dip(who) }
            }
            return
        }
        food.keep(now.bites)
        if shined, app.feed?.isClean(now) != true { bringFoodBack() }
        let guests = Set(now.guests(in: app.feed))
        for who in heads.keys where who != now.who && !guests.contains(who) { dismiss(who) }
        for who in before.bites where !now.bites.contains(who) { settle(who) }
        let hungry = now.bites.filter { !before.bites.contains($0) }
        if phase == .munch {
            for who in hungry { food.eat(who, true); settle(who) }
            for who in dish.bites where isTheirTurn(who) { heads[who]?.go(to: atBite(who)) }
        } else { crashIn(hungry) }
        if now.clean == true, before.clean == false { shine() }
        showUnheard()
    }

    private func dismiss(_ who: String) {
        heads.removeValue(forKey: who)?.layer.removeFromSuperlayer()
        worn[who] = nil
    }

    private func dress() {
        if let image = app.pantry.images[dish.photo], image !== served {
            served = image
            food.serve(image)
        }
        food.table = app.feed.map { dish.shares(in: $0).count } ?? 0
        if dish.isDrink {
            if let sauce = app.pantry.outlines[dish.photo]?.sauce, sauce != poured { crumbs.pour(sauce); poured = sauce }
            food.glass = dish.glass(in: app.feed, app.pantry.outlines[dish.photo])
        }
        if !dish.isDrink || food.glass != nil { for (slot, who) in dish.bites.enumerated() { food.mark(who, Self.bite(slot, of: dish, by: who, app: app)) } }
        reseat()
        for (who, head) in heads { head.sleep(isAsleep(who)) }
        for (who, head) in heads {
            let face = app.face(who)
            if worn[who] != face.closed { head.wear(face); worn[who] = face.closed }
        }
    }

    static func bite(_ slot: Int, of dish: Dish, by who: String, app: AppState) -> Bite {
        dish.bite(slot, by: who, in: app.feed, on: app.pantry.outlines[dish.photo] ?? .rough, page: dish.isCutout ? Food.cutSize : Food.photoSize, scale: dish.isCutout ? 1.19 : 1.1)
    }

    func head(at point: CGPoint) -> Head? {
        let spot = CGPoint(x: (point.x - bounds.midX) / scale + Self.middle.x, y: (point.y - bounds.midY) / scale + Self.middle.y)
        return heads.values.filter { !$0.layer.isHidden && hypot($0.now.x - spot.x, $0.now.y - spot.y) < Head.size.width * 0.55 * $0.now.s }.max { $0.layer.zPosition < $1.layer.zPosition }
    }

    func frameOnScreen(of who: String) -> CGRect {
        guard let head = heads[who], cast.window != nil else { return .zero }
        let side = Head.size.width * 0.9 * scale * head.now.s
        let box = CGRect(x: cast.bounds.midX + (head.now.x - Self.middle.x) * scale - side / 2, y: cast.bounds.midY + (head.now.y - Self.middle.y) * scale - side / 2, width: side, height: side)
        return UIAccessibility.convertToScreenCoordinates(box, in: cast)
    }

    func isAsleep(_ who: String) -> Bool { who != dish.who && !dish.bites.contains(who) && !dish.reviews.contains { $0.thread.contains { $0.who == who } } }

    private func slot(of who: String) -> Int { dish.bites.firstIndex(of: who) ?? 0 }

    func spot(_ who: String) -> (at: CGPoint, side: Double) {
        if dish.isDrink { let sip = sipping(slot(of: who)); return (sip.rim, sip.side) }
        let bite = food.bites[who]?.bite ?? Self.bite(slot(of: who), of: dish, by: who, app: app)
        return (CGPoint(x: bite.spot.x + Self.middle.x - food.size.width / 2, y: bite.spot.y + Self.middle.y - food.size.height / 2), bite.side)
    }

    func atBite(_ who: String) -> Head.Pose {
        if dish.isDrink { return sipping(slot(of: who)).head }
        let (at, side) = spot(who)
        return Self.munching(at: at, side)
    }

    private static func munching(at spot: CGPoint, _ side: Double) -> Head.Pose { Head.Pose(x: spot.x + side * 9, y: spot.y - mouthAt * Head.size.width * munching, r: side * 9, s: munching) }

    static func munching(at bite: Bite, of food: CGSize) -> Head.Pose { munching(at: CGPoint(x: bite.spot.x + middle.x - food.width / 2, y: bite.spot.y + middle.y - food.height / 2), bite.side) }

    private func reseat() {
        guard let feed = app.feed else { return }
        let guests = dish.guests(in: feed).map { (who: $0, chair: feed.chair(of: $0)) }.sorted { $0.chair < $1.chair }
        let plan = guests.map(\.who) + dish.setting.map { "\($0.kind) \($0.x) \($0.y)" }
        guard plan != seatedFor else { return }
        seatedFor = plan
        let found = room.seating(for: dish).seats(for: guests, keeping: seats), middle = Self.middle
        for (who, seat) in found where seats[who] != seat {
            let home = Head.Pose(x: middle.x + seat.x, y: middle.y + seat.y, r: seat.x / Seating.rim * Seating.lean, s: seat.size)
            if let head = heads[who] {
                let resting = head.goal == head.home
                head.home = home
                head.lookIn(from: seat.x)
                if resting { head.go(to: home) }
            } else {
                let head = Head(who: who, at: home)
                head.drinks = dish.isDrink
                head.stack(Head.homeLayer)
                head.lookIn(from: seat.x)
                heads[who] = head
                people.addSublayer(head.layer)
            }
        }
        seats = found
    }
}

extension Dish {
    func guests(in feed: Feed?) -> [String] {
        var seen: Set<String> = [who]
        return (bites + reviews.flatMap(\.thread).map(\.who) + (feed.map(sharers) ?? [])).filter { feed?.hidden?.contains($0) != true && seen.insert($0).inserted }
    }
}

struct PlateStageView: UIViewRepresentable {
    @Environment(AppState.self) private var app
    @Environment(\.displayScale) private var sharpness
    let dish: Dish
    let stains: [Stain]
    let room: Room
    let box: StageBox
    var replayed: (() -> Void)?

    func makeUIView(context: Context) -> PlateStage {
        let stage = PlateStage(dish: dish, app: app, room: room, sharpness: sharpness)
        if let replayed { (stage.isReplay, stage.replayed) = (true, replayed) }
        box.stage = stage
        return stage
    }

    func updateUIView(_ stage: PlateStage, context: Context) {
        CATransaction.begin()
        CATransaction.setDisableActions(true)
        stage.serve(dish)
        stage.cloth.lay(stains, in: room, above: room.nameTop(of: dish))
        stage.setGarnish(dish.stickers ?? [])
        CATransaction.commit()
    }
}

final class StillLayer: CALayer {
    override func action(forKey event: String) -> (any CAAction)? { nil }
}

@MainActor
final class StageBox { weak var stage: PlateStage? }

struct CastView: UIViewRepresentable {
    let box: StageBox

    func makeUIView(context: Context) -> CastHolder { CastHolder(box: box) }
    func updateUIView(_ view: CastHolder, context: Context) {}
}

final class CastHolder: UIView {
    private let box: StageBox

    init(box: StageBox) {
        self.box = box
        super.init(frame: .zero)
    }

    required init?(coder: NSCoder) { fatalError() }

    override func layoutSubviews() {
        super.layoutSubviews()
        guard let cast = box.stage?.cast else { return }
        if cast.superview != self { addSubview(cast) }
        cast.frame = bounds
        cast.arrange()
    }

    override func hitTest(_ point: CGPoint, with event: UIEvent?) -> UIView? {
        let hit = super.hitTest(point, with: event)
        return hit === self ? nil : hit
    }
}

final class Cast: UIView, UIGestureRecognizerDelegate {
    weak var stage: PlateStage?
    private var guests: [String: Guest] = [:]

    override var accessibilityElements: [Any]? {
        get {
            guard let stage, abs(stage.offCentre ?? 1) < 0.5 else { return [] }
            let seated = stage.heads.filter { $0.key != stage.dish.who && !$0.value.layer.isHidden }.keys.sorted()
            for who in seated where guests[who] == nil { guests[who] = Guest(who: who, stage: stage) }
            return (stage.bubble.alpha > 0 ? [stage.bubble] : []) + seated.compactMap { guests[$0] }
        }
        set {}
    }

    func arrange() { stage?.people.position = CGPoint(x: bounds.midX, y: bounds.midY) }

    override func gestureRecognizerShouldBegin(_ gesture: UIGestureRecognizer) -> Bool {
        guard let pan = gesture as? UIPanGestureRecognizer else { return true }
        let way = pan.velocity(in: self)
        return abs(way.x) > abs(way.y)
    }

    override func point(inside point: CGPoint, with event: UIEvent?) -> Bool { stage?.head(at: point) != nil }
}
