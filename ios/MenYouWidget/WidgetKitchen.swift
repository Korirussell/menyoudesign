import UIKit

enum WidgetKitchen {
    private static var shelf: URL { URL.cachesDirectory.appending(path: ChefKey.isMadeUp ? "made-up-widget" : "widget") }
    private static let pictureSide = 400.0

    #if DEBUG
    private static let sample = SampleKitchen()
    static var kitchen: any Kitchen { ChefKey.isMadeUp || ChefKey.saved == SampleKitchen.key ? sample : LiveKitchen() }
    #else
    static let kitchen: any Kitchen = LiveKitchen()
    #endif

    static func newest() async -> Serving.Moment {
        guard ChefKey.saved != nil else {
            try? FileManager.default.removeItem(at: shelf)
            return .signedOut
        }
        let menu = shelf.appending(path: "feed"), old = try? Data(contentsOf: menu)
        let have = old.flatMap { try? JSONDecoder().decode(Feed.self, from: $0) }.flatMap { isPlated($0) ? $0.version : nil }
        var answer = try? await kitchen.ask("feed", have.map { ["have": $0] } ?? [:])
        if answer.map(Feed.isSame) != false { answer = old }
        guard let answer, let feed = try? JSONDecoder().decode(Feed.self, from: answer) else { return .quiet }
        try? FileManager.default.createDirectory(at: shelf, withIntermediateDirectories: true)
        try? answer.write(to: menu, options: .atomic)
        guard let dish = feed.newestFromFriends else { return .quiet }
        let image = await photo(of: dish, in: feed).flatMap(UIImage.init)?.shrunk(to: pictureSide)
        return .dish(Plated(dish: dish, cook: feed.members.first { $0.id == dish.who }?.name ?? "", image: image, feed: feed, cloth: feed.cloth(of: dish.who), mine: dish.bite(by: feed.me), chomped: dish.bites.contains(feed.me), clean: feed.isClean(dish)))
    }

    private static func isPlated(_ feed: Feed) -> Bool {
        feed.newestFromFriends.map { FileManager.default.fileExists(atPath: shelf.appending(path: $0.id).path()) } ?? true
    }

    private static func photo(of dish: Dish, in feed: Feed) async -> Data? {
        let kept = shelf.appending(path: dish.id)
        if let photo = try? Data(contentsOf: kept) { return photo }
        guard let link = feed.links[dish.photo], let photo = try? await kitchen.file(link) else { return nil }
        for old in (try? FileManager.default.contentsOfDirectory(at: shelf, includingPropertiesForKeys: nil)) ?? [] where old.lastPathComponent != "feed" { try? FileManager.default.removeItem(at: old) }
        try? photo.write(to: kept, options: .atomic)
        return photo
    }
}

private extension UIImage {
    func shrunk(to side: Double) async -> UIImage? {
        let scale = min(1, side / max(size.width, size.height))
        return await byPreparingThumbnail(ofSize: CGSize(width: size.width * scale, height: size.height * scale))
    }
}
