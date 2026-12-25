import CoreGraphics

struct Share {
    static let chairs = [-46.0, 134, 46, -134, 178, 2, -75, 90, 112, 68], fewest = 3
    private static let rings = [1.5, 1.32, 1.14, 0.96, 0.78, 0.6, 0.42, 0.24, 0.06], crust = 0.62, apart = 1.05, mouthful = 0.089, bitesAt = 0.8
    let from, to: Double
    var middle: Double { (from + to) / 2 }

    static func cut(for friends: [(who: String, chair: Int)]) -> [String: Share] {
        guard friends.count >= fewest else { return [:] }
        let ring = friends.map { (who: $0.who, chair: $0.chair, angle: (chairs[$0.chair % chairs.count] + 360).truncatingRemainder(dividingBy: 360)) }.sorted { ($0.angle, $0.chair) < ($1.angle, $1.chair) }
        let wide = 360 / Double(ring.count), turn = ring.enumerated().reduce(0) { $0 + $1.element.angle - Double($1.offset) * wide } / Double(ring.count)
        return Dictionary(uniqueKeysWithValues: ring.enumerated().map { i, friend in (friend.who, Share(from: turn + (Double(i) - 0.5) * wide, to: turn + (Double(i) + 0.5) * wide)) })
    }

    func bite(outOf food: CGRect, on page: CGSize) -> Bite {
        let r = min(page.width, page.height) * Self.mouthful, all = CGRect(origin: .zero, size: page), aim = middle * .pi / 180
        func spot(_ angle: Double, _ far: Double) -> CGPoint { CGPoint(x: food.midX + cos(angle) * food.width / 2 * far, y: food.midY + sin(angle) * food.height / 2 * far) }
        let nibbles = Self.rings.flatMap { far in
            let reach = (food.width * food.height).squareRoot() / 2 * far, crust = r * Self.crust / reach, start = from * .pi / 180 + crust, end = to * .pi / 180 - crust
            let steps = max(1, ((end - start) * reach / (r * Self.apart)).rounded(.up)), angles = end <= start ? [aim] : stride(from: 0, through: steps, by: 1).map { start + (end - start) * $0 / steps }
            return angles.map { spot($0, far) }.map { CGRect(x: $0.x - r, y: $0.y - r, width: r * 2, height: r * 2) }.filter(all.intersects)
        }
        return Bite(spot: spot(aim, Self.bitesAt), side: cos(aim) < 0 ? -1 : 1, nibbles: nibbles, isShare: true)
    }
}

extension Dish {
    func sharers(in feed: Feed) -> [String] {
        var seen: Set<String> = [who]
        return tables.flatMap(\.tableFor).filter { friend in seen.insert(friend).inserted && feed.members.contains { $0.id == friend } }
    }

    func shares(in feed: Feed) -> [String: Share] {
        Share.cut(for: sharers(in: feed).map { friend in (friend, feed.members.firstIndex { $0.id == friend } ?? 0) })
    }

    func bite(_ slot: Int, by who: String, in feed: Feed?, on outline: FoodOutline, page: CGSize, scale: Double) -> Bite {
        if let share = feed.flatMap({ shares(in: $0)[who] }) { return share.bite(outOf: isCutout ? outline.food(on: page) : CGRect(origin: .zero, size: page), on: page) }
        return isCutout ? outline.bite(slot, size: page.width, scale: bite(by: who).scale * scale) : .photo(slot, in: page, scale: bite(by: who).scale * scale)
    }
}
