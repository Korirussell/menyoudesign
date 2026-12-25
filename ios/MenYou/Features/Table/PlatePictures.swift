import SwiftUI

@MainActor
@Observable
final class PlatePictures {
    nonisolated static let size = CGSize(width: PlateStage.size.width / 2, height: PlateStage.size.height / 2)
    nonisolated private static let sharpness = 3.0
    nonisolated static let headRoom = 40.0
    private struct Guest { let face: UIImage?, hat: CGImage?, seat: Seat }
    private(set) var pictures: [String: (plate: UIImage, heads: UIImage)] = [:]
    private var tiles: [String: (look: String, picture: UIImage)] = [:]
    private(set) var isLaid = false
    private static let warmTiles = 10, breath = Duration.milliseconds(60)
    @ObservationIgnored private var drawn: [String: String] = [:]

    func draw(_ dishes: [Dish], for app: AppState) async {
        for dish in dishes {
            guard let photo = app.pantry.images[dish.photo] else { continue }
            let isClean = app.feed?.isClean(dish) == true, gold = app.feed?.gold?.dish == dish.id
            let guests = dish.guests(in: app.feed), faces = guests.map(app.face), look = "\(isClean)\(gold)\(dish.plateStyle)\(guests)\(dish.setting)\(faces.map { $0.closed != nil })\(app.pantry.outlines[dish.photo] != nil)"
            guard drawn[dish.id] != look else { continue }
            if isClean, let bare = PlateStage.finished(for: dish, app: app, gold: gold) {
                pictures[dish.id] = (Self.draw(bare), UIImage())
                drawn[dish.id] = look
                continue
            }
            let plate = PlateStage.picture(of: dish.plateStyle)
            let seats = Self.seating(for: dish).seats(for: guests.map { ($0, app.feed?.chair(of: $0) ?? 0) })
            let seated = zip(guests, faces).compactMap { who, face in seats[who].map { Guest(face: face.closed, hat: Head.hat(face.hat), seat: $0) } }
            let picture = await Task.detached(priority: .utility) { Self.draw(photo, on: plate, fills: !dish.isCutout, seated) }.value
            guard !Task.isCancelled else { return }
            pictures[dish.id] = picture
            drawn[dish.id] = look
        }
    }

    private static func seating(for dish: Dish) -> Seating {
        let usual = Room.table.seating(for: dish), clock = Seating.Obstacle(centre: CGPoint(x: -95, y: -190), half: CGSize(width: 105, height: 32), turn: 0, round: false)
        return Seating(things: usual.things + [clock], bounds: usual.bounds)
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

    nonisolated private static func draw(_ photo: UIImage, on plate: (image: CGImage, size: CGSize)?, fills: Bool, _ guests: [Guest]) -> (plate: UIImage, heads: UIImage) {
        let paper = UIGraphicsImageRendererFormat()
        paper.scale = sharpness
        let middle = PlateStage.middle, size = fills ? Food.photoSize : Food.cutSize
        let food = Food.plain(photo, size: size, fills: fills, sharpness: 2)
        let served = UIGraphicsImageRenderer(size: Self.size, format: paper).image { page in
            let pen = page.cgContext
            pen.scaleBy(x: 0.5, y: 0.5)
            if let plate { UIImage(cgImage: plate.image).draw(in: CGRect(x: middle.x - plate.size.width / 2, y: middle.y - plate.size.height / 2, width: plate.size.width, height: plate.size.height)) }
            food.draw(in: CGRect(x: middle.x - size.width / 2, y: middle.y - size.height / 2, width: size.width, height: size.height))
        }
        let heads = UIGraphicsImageRenderer(size: CGSize(width: Self.size.width, height: Self.size.height + headRoom), format: paper).image { page in
            let pen = page.cgContext
            pen.scaleBy(x: 0.5, y: 0.5)
            for guest in guests {
                let seat = guest.seat, head = Head.size
                pen.saveGState()
                pen.translateBy(x: middle.x + seat.x, y: middle.y + seat.y + headRoom)
                pen.rotate(by: seat.x / Seating.rim * Seating.lean * .pi / 180)
                pen.scaleBy(x: seat.size, y: seat.size)
                pen.translateBy(x: -head.width / 2, y: -head.height / 2)
                if let face = guest.face { face.draw(in: CGRect(origin: .zero, size: head)) }
                if let hat = guest.hat {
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
