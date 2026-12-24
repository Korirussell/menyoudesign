import SwiftUI

@MainActor
@Observable
final class PlatePictures {
    nonisolated static let size = CGSize(width: PlateStage.size.width / 2, height: PlateStage.size.height / 2)
    nonisolated private static let sharpness = 3.0
    private struct Eater { let face: UIImage?, hat: CGImage?, bite: Bite }
    private(set) var pictures: [String: (plate: UIImage, heads: UIImage, stains: [(stain: Stain, picture: UIImage)])] = [:]
    private var tiles: [String: (look: String, picture: UIImage)] = [:]
    private(set) var isLaid = false
    private static let warmTiles = 10, breath = Duration.milliseconds(60)
    @ObservationIgnored private var drawn: [String: String] = [:]

    func draw(_ dishes: [Dish], for app: AppState, dark: Bool) async {
        for dish in dishes {
            guard let photo = app.pantry.images[dish.photo] else { continue }
            let stains = app.feed?.isClean(dish) == true ? [] : dish.stains(for: app, cloth: app.feed?.cloth(of: dish.who) ?? Cloth.plain, dark: dark)
            let faces = dish.bites.map(app.face), look = "\(dish.plateStyle)\(dish.bites.map { "\($0)\(dish.bite(by: $0))" })\(faces.map { $0.closed != nil })\(app.pantry.outlines[dish.photo] != nil)\(stains.hashValue)"
            guard drawn[dish.id] != look else { continue }
            let plate = PlateStage.picture(of: dish.plateStyle)
            let eaters = dish.bites.enumerated().map { slot, who in Eater(face: faces[slot].closed, hat: Head.hat(faces[slot].hat), bite: PlateStage.bite(slot, of: dish, by: who, app: app)) }
            let picture = await Task.detached(priority: .utility) { (Self.draw(photo, on: plate, fills: !dish.isCutout, eaters), stains.map { (stain: $0, picture: $0.drawn()) }) }.value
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

    nonisolated private static func draw(_ photo: UIImage, on plate: (image: CGImage, size: CGSize)?, fills: Bool, _ eaters: [Eater]) -> (plate: UIImage, heads: UIImage) {
        let paper = UIGraphicsImageRendererFormat()
        paper.scale = sharpness
        let middle = PlateStage.middle, size = fills ? Food.photoSize : Food.cutSize
        let food = Food.picture(Food.plain(photo, size: size, fills: fills, sharpness: 2), nibbles: eaters.flatMap(\.bite.nibbles), size: size, sharpness: 2)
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
                let side = eater.bite.side, head = Head.size
                pen.saveGState()
                pen.translateBy(x: middle.x - size.width / 2 + eater.bite.spot.x + side * 9, y: middle.y - size.height / 2 + eater.bite.spot.y - PlateStage.mouthAt * head.width * PlateStage.munching)
                pen.rotate(by: side * 9 * .pi / 180)
                pen.scaleBy(x: PlateStage.munching, y: PlateStage.munching)
                pen.translateBy(x: -head.width / 2, y: -head.height / 2)
                if let face = eater.face { face.draw(in: CGRect(origin: .zero, size: head)) }
                if let hat = eater.hat {
                    let box = Head.hatBox
                    pen.translateBy(x: box.midX, y: box.midY)
                    pen.rotate(by: Head.hatTilt)
                    UIImage(cgImage: hat).draw(in: CGRect(x: -box.width / 2, y: -box.height / 2, width: box.width, height: box.height))
                }
                pen.restoreGState()
            }
        }
        return (served, heads)
    }
}
