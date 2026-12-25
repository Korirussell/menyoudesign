import SwiftUI

@MainActor
@Observable
final class PlatePictures {
    nonisolated static let size = CGSize(width: PlateStage.size.width / 2, height: PlateStage.size.height / 2)
    nonisolated private static let sharpness = 3.0
    private struct Eater { let face: UIImage?, hat: CGImage?, pose: Head.Pose, straw: (rim: CGPoint, side: Double, color: CGColor)? }
    private(set) var pictures: [String: (plate: UIImage, heads: UIImage, stains: [(stain: Stain, picture: UIImage)])] = [:]
    private var tiles: [String: (look: String, picture: UIImage)] = [:]
    private(set) var isLaid = false
    private static let warmTiles = 10, breath = Duration.milliseconds(60)
    @ObservationIgnored private var drawn: [String: String] = [:]

    func draw(_ dishes: [Dish], for app: AppState, dark: Bool) async {
        for dish in dishes {
            guard let photo = app.pantry.images[dish.photo] else { continue }
            let stains = app.feed?.isClean(dish) == true ? [] : dish.stains(for: app, cloth: app.feed?.cloth(of: dish.who) ?? Cloth.plain, dark: dark)
            let isClean = app.feed?.isClean(dish) == true, gold = app.feed?.gold?.dish == dish.id
            let faces = dish.bites.map(app.face), look = "\(isClean)\(gold)\(dish.plateStyle)\(dish.bites.map { "\($0)\(dish.bite(by: $0))" })\(faces.map { $0.closed != nil })\(app.pantry.outlines[dish.photo] != nil)\(dish.tableFor ?? [])\(stains.hashValue)"
            guard drawn[dish.id] != look else { continue }
            if isClean, let bare = PlateStage.finished(for: dish, app: app, gold: gold) {
                pictures[dish.id] = (Self.draw(bare), UIImage(), [])
                drawn[dish.id] = look
                continue
            }
            let plate = PlateStage.picture(of: dish.plateStyle)
            let glass = dish.glass(in: app.feed, app.pantry.outlines[dish.photo]).map { glass in (glass, Double(dish.bites.filter { app.feed.map(dish.sharers)?.contains($0) == true }.count) / Double(glass.sharers)) }
            let food = dish.isCutout ? Food.cutSize : Food.photoSize, bites = dish.isDrink ? [] : dish.bites.enumerated().map { PlateStage.bite($0, of: dish, by: $1, app: app) }
            let eaters = (dish.isDrink ? dish.bites.prefix(Sipping.most) : dish.bites[...]).enumerated().map { slot, _ in
                let face = faces[slot], hat = Head.hat(face.hat)
                guard dish.isDrink else { return Eater(face: face.closed, hat: hat, pose: PlateStage.munching(at: bites[slot], of: food), straw: nil) }
                let sip = PlateStage.sipping(slot, of: dish, app: app, turns: 1)
                return Eater(face: face.closed?.cgImage.flatMap(Head.pinched).map { UIImage(cgImage: $0) }, hat: hat, pose: sip.head, straw: (sip.rim, sip.side, UIColor(face.hat.color).cgColor))
            }
            let picture = await Task.detached(priority: .utility) { (Self.draw(photo, on: plate, fills: !dish.isCutout, bites.flatMap(\.nibbles), glass, eaters), stains.map { (stain: $0, picture: $0.drawn()) }) }.value
            guard !Task.isCancelled else { return }
            pictures[dish.id] = (picture.0.plate, picture.0.heads, picture.1)
            drawn[dish.id] = look
        }
    }

    private func tileLook(of dish: Dish, app: AppState, dark: Bool) -> String {
        let loaded = dish.setting.map { $0.photo.map { app.pantry.images[$0] != nil } ?? true }
        return "\(drawn[dish.id] ?? "")\(dish.name)\(dish.clock)\(dish.setting)\(loaded)\(app.face(dish.who).closed != nil)\(dark)"
    }

    func tile(of dish: Dish, app: AppState, dark: Bool) -> UIImage? {
        tiles[dish.id].flatMap { $0.look == tileLook(of: dish, app: app, dark: dark) ? $0.picture : nil }
    }

    func setPlaces(for dishes: [Dish], in room: Room, for app: AppState, dark: Bool, sharpness: Double) async {
        let near = dishes.prefix(Self.warmTiles)
        tiles = tiles.filter { tile in near.contains { $0.id == tile.key } }
        for dish in near where pictures[dish.id] != nil && tile(of: dish, app: app, dark: dark) == nil {
            repeat { try? await Task.sleep(for: Self.breath) } while !Task.isCancelled && app.room.isBusy
            guard !Task.isCancelled else { return }
            let maker = ImageRenderer(content: PlaceSetting(dish: dish, room: room).environment(app).environment(\.colorScheme, dark ? .dark : .light))
            maker.scale = sharpness
            if let picture = maker.uiImage { tiles[dish.id] = (tileLook(of: dish, app: app, dark: dark), picture) }
        }
        isLaid = true
    }

    nonisolated private static func draw(_ bare: CGImage) -> UIImage {
        let paper = UIGraphicsImageRendererFormat(), grown = PlateStage.polishGrown / 2, size = CGSize(width: Double(bare.width) * grown, height: Double(bare.height) * grown)
        paper.scale = sharpness
        return UIGraphicsImageRenderer(size: Self.size, format: paper).image { _ in UIImage(cgImage: bare).draw(in: CGRect(x: PlateStage.middle.x / 2 - size.width / 2, y: PlateStage.middle.y / 2 - size.height / 2, width: size.width, height: size.height)) }
    }

    nonisolated private static func draw(_ photo: UIImage, on plate: (image: CGImage, size: CGSize)?, fills: Bool, _ nibbles: [CGRect], _ glass: (Food.Glass, gone: Double)?, _ eaters: [Eater]) -> (plate: UIImage, heads: UIImage) {
        let paper = UIGraphicsImageRendererFormat()
        paper.scale = sharpness
        let middle = PlateStage.middle, size = fills ? Food.photoSize : Food.cutSize
        let whole = Food.plain(photo, size: size, fills: fills, sharpness: 2)
        let food = glass.map { Food.drunk(whole, $0.0, gone: $0.gone, size: size, sharpness: 2) } ?? Food.picture(whole, nibbles: nibbles, size: size, sharpness: 2)
        let served = UIGraphicsImageRenderer(size: Self.size, format: paper).image { page in
            let pen = page.cgContext
            pen.scaleBy(x: 0.5, y: 0.5)
            if let plate { UIImage(cgImage: plate.image).draw(in: CGRect(x: middle.x - plate.size.width / 2, y: middle.y - plate.size.height / 2, width: plate.size.width, height: plate.size.height)) }
            food.draw(in: CGRect(x: middle.x - size.width / 2, y: middle.y - size.height / 2, width: size.width, height: size.height))
        }
        let heads = UIGraphicsImageRenderer(size: Self.size, format: paper).image { page in
            let pen = page.cgContext
            pen.scaleBy(x: 0.5, y: 0.5)
            for eater in eaters {
                let pose = eater.pose, head = Head.size
                pen.saveGState()
                pen.translateBy(x: pose.x, y: pose.y)
                pen.rotate(by: pose.r * .pi / 180)
                pen.scaleBy(x: pose.s, y: pose.s)
                pen.translateBy(x: -head.width / 2, y: -head.height / 2)
                if let face = eater.face { face.draw(in: CGRect(origin: .zero, size: head)) }
                if let hat = eater.hat {
                    let box = Head.hatBox
                    pen.translateBy(x: box.midX, y: box.midY)
                    pen.rotate(by: Head.hatTilt)
                    UIImage(cgImage: hat).draw(in: CGRect(x: -box.width / 2, y: -box.height / 2, width: box.width, height: box.height))
                }
                pen.restoreGState()
                if let straw = eater.straw {
                    let turn = pose.r * .pi / 180, down = Head.toLips * pose.s, lips = CGPoint(x: pose.x - sin(turn) * down, y: pose.y + cos(turn) * down)
                    Straws.draw(Straws.sunk(from: straw.rim, side: straw.side), straw.color, pen, alpha: Straws.under)
                    Straws.draw(Straws.path(from: lips, to: straw.rim), straw.color, pen)
                }
            }
        }
        return (served, heads)
    }
}
