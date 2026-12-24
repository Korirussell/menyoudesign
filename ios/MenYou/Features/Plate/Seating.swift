import CoreGraphics

struct Seat: Equatable { var x, y, size: Double }

struct Seating {
    struct Obstacle { let centre: CGPoint, half: CGSize, turn: Double, round: Bool }
    static let lean = 9.0, angles = [-46.0, 134, 46, -134, 178, 2, -75, 90, 112, 68], rim = 167.0
    private static let radii = [167.0, 156, 145, 134, 123, 112], sizes = [1.0, 0.9, 0.8, 0.7]
    private static let face = 29.0, hat = 17.0, hatUp = 37.0, elbow = 60.0, wide = 36.0, sliver = 3.0
    let things: [Obstacle]
    let bounds: CGRect

    func seats(for guests: [(who: String, chair: Int)], keeping taken: [String: Seat] = [:]) -> [String: Seat] {
        for size in Self.sizes {
            var seats = taken.filter { seat in guests.contains { $0.who == seat.key } && seat.value.size == size && fits(seat.value, among: []) }
            if guests.allSatisfy({ guest in
                if seats[guest.who] != nil { return true }
                seats[guest.who] = best(for: guest.chair, size: size, among: Array(seats.values))
                return seats[guest.who] != nil
            }) { return seats }
        }
        return Dictionary(uniqueKeysWithValues: guests.map { ($0.who, spot(Self.angles[$0.chair % Self.angles.count], Self.rim, Self.sizes.last!)) })
    }

    private func spot(_ angle: Double, _ radius: Double, _ size: Double) -> Seat { Seat(x: cos(angle * .pi / 180) * radius, y: sin(angle * .pi / 180) * radius, size: size) }

    private func best(for chair: Int, size: Double, among others: [Seat]) -> Seat? {
        let wanted = Self.angles[chair % Self.angles.count]
        var best: (seat: Seat, cost: Double)?
        for radius in Self.radii {
            for step in 0..<90 {
                let off = Double((step + 1) / 2 * (step % 2 == 0 ? 4 : -4)), cost = abs(off) + (Self.rim - radius) * 1.1
                if cost >= best?.cost ?? .infinity { continue }
                let seat = spot(wanted + off, radius, size)
                if fits(seat, among: others) { best = (seat, cost) }
            }
        }
        return best?.seat
    }

    func fits(_ seat: Seat, among others: [Seat]) -> Bool {
        let face = Self.face * seat.size, top = seat.y - (Self.hatUp + Self.hat) * seat.size
        guard abs(seat.x) + Self.wide * seat.size <= bounds.maxX, top >= bounds.minY, seat.y + face <= bounds.maxY else { return false }
        return covered(seat) <= Self.sliver && others.allSatisfy { hypot($0.x - seat.x, $0.y - seat.y) >= Self.elbow * max(seat.size, $0.size) }
    }

    func covered(_ seat: Seat) -> Double {
        things.map { max(Self.face * seat.size - gap(from: CGPoint(x: seat.x, y: seat.y), to: $0), Self.hat * seat.size - gap(from: CGPoint(x: seat.x, y: seat.y - Self.hatUp * seat.size), to: $0)) }.max() ?? 0
    }

    private func gap(from spot: CGPoint, to thing: Obstacle) -> Double {
        let dx = spot.x - thing.centre.x, dy = spot.y - thing.centre.y
        if thing.round { return hypot(dx, dy) - thing.half.width }
        let turn = -thing.turn * .pi / 180, x = abs(dx * cos(turn) - dy * sin(turn)) - thing.half.width, y = abs(dx * sin(turn) + dy * cos(turn)) - thing.half.height
        return hypot(max(x, 0), max(y, 0)) + min(max(x, y), 0)
    }
}

extension Room {
    private static let headerWide = 215.0, headerTall = 44.0, headerAt = 54.0, air = 4.0

    func scale(for dish: Dish) -> Double { unit * (dish.setting.isEmpty ? PlateStage.alone : PlateStage.withThings) }

    func halfWide(for dish: Dish) -> Double { (size.width / 2 - Self.air) / scale(for: dish) }

    func nameTop(of dish: Dish) -> Double { size.height - Self.nameUp - GiantName.height(of: dish.name, in: nameWide) }

    func nameTop(of dish: Dish, scale: Double) -> Double { (nameTop(of: dish) - middle.y) / scale }

    func seating(for dish: Dish) -> Seating {
        let scale = scale(for: dish), up = (top + Self.headerAt - middle.y) / scale, nameTop = size.height - Self.nameUp - 100 * unit
        var things = dish.setting.map { thing in
            let spot = spot(thing), box = TableThing.sizes[thing.kind]!, grown = unit / scale
            return Seating.Obstacle(centre: CGPoint(x: (spot.x - middle.x) / scale, y: (spot.y - middle.y) / scale), half: CGSize(width: box.width / 2 * grown, height: box.height / 2 * grown), turn: thing.turn, round: thing.kind == .place)
        }
        let header = CGSize(width: Self.headerWide / scale, height: Self.headerTall / scale)
        things.append(Seating.Obstacle(centre: CGPoint(x: -middle.x / scale + header.width / 2, y: up + header.height / 2), half: CGSize(width: header.width / 2, height: header.height / 2), turn: 0, round: false))
        let wide = halfWide(for: dish)
        return Seating(things: things, bounds: CGRect(x: -wide, y: up - 6, width: wide * 2, height: (nameTop - middle.y) / scale - up + 6))
    }
}

extension Feed {
    func chair(of who: String) -> Int { members.firstIndex { $0.id == who } ?? 0 }
}
