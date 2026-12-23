import UIKit

enum WidgetKitchen {
    private static let shelf = URL.cachesDirectory.appending(path: "widget")
    private static let pictureSide = 400.0

    #if DEBUG
    private static let sample = SampleKitchen()
    static var kitchen: any Kitchen { ChefKey.saved == SampleKitchen.key ? sample : LiveKitchen() }
    #else
    static let kitchen: any Kitchen = LiveKitchen()
    #endif

    static func newest() async -> Serving.Moment {
        guard ChefKey.saved != nil else {
            try? FileManager.default.removeItem(at: shelf)
            return .signedOut
        }
        let menu = shelf.appending(path: "feed")
        guard let data = (try? await kitchen.ask("feed")) ?? (try? Data(contentsOf: menu)), let feed = try? JSONDecoder().decode(Feed.self, from: data), let dish = feed.newestFromFriends else { return .quiet }
        let image = await photo(of: dish, in: feed).flatMap(UIImage.init)?.shrunk(to: pictureSide)
        try? data.write(to: menu, options: .atomic)
        return .dish(Plated(dish: dish, cook: feed.members.first { $0.id == dish.who }?.name ?? "", image: image, chomped: dish.bites.contains(feed.me), clean: feed.isClean(dish)))
    }

    private static func photo(of dish: Dish, in feed: Feed) async -> Data? {
        let kept = shelf.appending(path: dish.id)
        if let photo = try? Data(contentsOf: kept) { return photo }
        guard let link = feed.links[dish.photo], let photo = try? await kitchen.file(link) else { return nil }
        try? FileManager.default.removeItem(at: shelf)
        try? FileManager.default.createDirectory(at: shelf, withIntermediateDirectories: true)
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
