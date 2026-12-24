import SwiftUI

@MainActor
final class PlateStage: UIView {
    nonisolated static let size = CGSize(width: 390, height: 400), middle = CGPoint(x: 195, y: 198)
    nonisolated static let munching = 1.2, mouthAt = 0.3
    static let alone = 1.16, withThings = 0.94
    static let seats = [-46.0, 134, 46, -134, 178, 2, -90], rim = 167.0
    private static let plateGrown = 300.0 / 256, stickerGrown = 300.0 / 256, plateSharpness = 3.6
    private static var plates: [PlateStyle: CGImage] = [:], stickers: [String: CGImage] = [:]

    let dish: Dish
    let app: AppState
    let world = CALayer()
    let food: Food
    let crumbs = Crumbs(middle: PlateStage.middle)
    var heads: [String: Head] = [:]
    private let plate = CALayer(), garnish = CALayer()
    private var worn: [String: UIImage?] = [:]
    private var served: UIImage?
    private let sharpness: Double

    var me: String { app.feed?.me ?? "" }
    var fresh: Dish { app.feed?.dishes.first { $0.id == dish.id } ?? dish }

    init(dish: Dish, app: AppState, scale: Double, sharpness: Double) {
        self.dish = dish
        self.app = app
        self.sharpness = sharpness * scale
        food = Food(fills: dish.plateStyle == .photo, middle: Self.middle, sharpness: sharpness * scale)
        super.init(frame: CGRect(origin: .zero, size: Self.size))
        world.bounds.size = Self.size
        world.setAffineTransform(CGAffineTransform(scaleX: scale, y: scale))
        world.anchorPoint = CGPoint(x: Self.middle.x / Self.size.width, y: Self.middle.y / Self.size.height)
        layer.addSublayer(world)
        setPlate()
        crumbs.plate.zPosition = 3
        food.layer.zPosition = 4
        garnish.zPosition = 4.5
        crumbs.air.zPosition = 9
        for part in [plate, crumbs.plate, food.layer, garnish, crumbs.air] { world.addSublayer(part) }
        crumbs.scatter(min(34, dish.bites.count * 7), seed: dish.id)
    }

    required init?(coder: NSCoder) { fatalError() }

    override func layoutSubviews() {
        super.layoutSubviews()
        world.position = CGPoint(x: bounds.midX, y: bounds.midY)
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
        garnish.sublayers?.forEach { $0.removeFromSuperlayer() }
        for sticker in stickers where Sticker.all.contains(sticker.id) {
            if Self.stickers[sticker.id] == nil {
                let maker = ImageRenderer(content: StickerView(sticker: Sticker(id: sticker.id, x: 5, y: 5, turn: 0)).frame(width: 60, height: 60))
                maker.scale = 4
                Self.stickers[sticker.id] = maker.cgImage
            }
            let layer = CALayer(), x = sticker.x + Sticker.size / 2 - DishPicture.size.width / 2, y = sticker.y + Sticker.size / 2 - DishPicture.size.height / 2
            layer.contents = Self.stickers[sticker.id]
            layer.bounds.size = CGSize(width: 60 * Self.stickerGrown, height: 60 * Self.stickerGrown)
            layer.position = CGPoint(x: Self.middle.x + x * Self.stickerGrown, y: Self.middle.y + y * Self.stickerGrown)
            layer.setAffineTransform(CGAffineTransform(rotationAngle: sticker.turn * .pi / 180))
            garnish.addSublayer(layer)
        }
    }

    func dress() {
        if let image = app.pantry.images[dish.photo], image !== served {
            served = image
            food.serve(image)
        }
        let dish = fresh
        for (slot, who) in dish.bites.enumerated() { food.mark(slot, mark(slot, by: who)) }
        for who in dish.guests(hidden: app.feed?.hidden ?? []) where heads[who] == nil { seat(who) }
        for (who, head) in heads {
            let face = app.face(who)
            if worn[who] != face.closed { head.wear(face); worn[who] = face.closed }
        }
    }

    func mark(_ slot: Int, by who: String) -> Bite { Self.bite(slot, of: fresh, by: who, app: app) }

    static func bite(_ slot: Int, of dish: Dish, by who: String, app: AppState) -> Bite {
        let scale = dish.bite(by: who).scale
        guard dish.isCutout else { return .photo(slot, in: Food.photoSize, scale: scale * 1.1) }
        return (app.pantry.outlines[dish.photo] ?? .rough).bite(slot, size: Food.cutSize.width, scale: scale * 1.19)
    }

    func spot(_ slot: Int) -> (at: CGPoint, side: Double) {
        let bite = food.bites[slot]?.bite ?? mark(slot, by: "")
        return (CGPoint(x: bite.spot.x + Self.middle.x - food.size.width / 2, y: bite.spot.y + Self.middle.y - food.size.height / 2), bite.side)
    }

    func atBite(_ slot: Int) -> Head.Pose {
        let (at, side) = spot(slot)
        return Head.Pose(x: at.x + side * 9, y: at.y - Self.mouthAt * Head.size.width * Self.munching, r: side * 9, s: Self.munching)
    }

    @discardableResult
    func seat(_ who: String) -> Head {
        let taken = heads.keys.filter { $0 != dish.who }.count, angle = Self.seats[taken % Self.seats.count] * .pi / 180
        let head = Head(who: who, at: Head.Pose(x: Self.middle.x + cos(angle) * Self.rim, y: Self.middle.y + sin(angle) * Self.rim, r: cos(angle) * 18))
        head.homeLayer = sin(angle) > 0.2 ? 6 : 1
        head.stack(head.homeLayer)
        heads[who] = head
        world.addSublayer(head.layer)
        return head
    }
}

extension Dish {
    func guests(hidden: [String]) -> [String] {
        var seen: Set<String> = [who]
        return (bites + reviews.flatMap(\.thread).map(\.who)).filter { !hidden.contains($0) && seen.insert($0).inserted }
    }
}

struct PlateStageView: UIViewRepresentable {
    @Environment(AppState.self) private var app
    @Environment(\.displayScale) private var sharpness
    let dish: Dish
    let scale: Double

    func makeUIView(context: Context) -> PlateStage { PlateStage(dish: dish, app: app, scale: scale, sharpness: sharpness) }

    func updateUIView(_ stage: PlateStage, context: Context) {
        CATransaction.begin()
        CATransaction.setDisableActions(true)
        stage.dress()
        stage.setGarnish(dish.stickers ?? [])
        CATransaction.commit()
    }
}
