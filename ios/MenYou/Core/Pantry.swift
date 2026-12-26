import SwiftUI

@Observable @MainActor
final class Pantry {
    private(set) var images: [String: UIImage] = [:]
    private(set) var outlines: [String: FoodOutline] = [:]
    @ObservationIgnored private var links: [String: String] = [:]
    @ObservationIgnored private var borrowed: [String: String] = [:]
    @ObservationIgnored private var loading: Set<String> = []
    @ObservationIgnored private var voices: [String: [String]] = [:]
    @ObservationIgnored private var tuning: Set<String> = []
    @ObservationIgnored private var linksEnd = Date.distantPast
    private let shelf = Pantry.place
    private static var place: URL { URL.cachesDirectory.appending(path: ChefKey.isMadeUp ? "made-up-files" : "kitchen-files") }
    private static let menu = "feed", linksLast = 50 * 60.0, patience = 30, largest = 1000.0

    func keep(_ answer: Data) {
        linksEnd = .now + Self.linksLast
        try? FileManager.default.createDirectory(at: shelf, withIntermediateDirectories: true)
        try? answer.write(to: shelf.appending(path: Self.menu), options: .atomic)
    }

    func lastFeed() -> Feed? {
        let menu = shelf.appending(path: Self.menu)
        guard let answer = try? Data(contentsOf: menu), let feed = try? JSONDecoder().decode(Feed.self, from: answer) else { return nil }
        let saved = (try? FileManager.default.attributesOfItem(atPath: menu.path()))?[.modificationDate] as? Date
        linksEnd = (saved ?? .distantPast) + Self.linksLast
        return feed
    }

    func needsLinks(for feed: Feed) -> Bool {
        linksEnd < .now && (feed.files + feed.recordings).contains { !FileManager.default.fileExists(atPath: spot(for: $0).path()) }
    }

    private func spot(for path: String) -> URL { shelf.appending(path: path.replacing("/", with: "-")) }

    func stock(_ feed: Feed, from kitchen: any Kitchen) {
        links = (linksEnd > .now ? feed.links : [:]).merging(borrowed) { ours, _ in ours }
        let wanted = feed.files + borrowed.keys
        images = images.filter { wanted.contains($0.key) }
        throwOut(keeping: Set(wanted + feed.recordings))
        for path in wanted where images[path] == nil && loading.insert(path).inserted {
            Task {
                defer { loading.remove(path) }
                guard let data = try? await Data(contentsOf: file(path, from: kitchen)), let image = await Self.ready(data) else { return }
                if path.hasSuffix(".png"), path.hasPrefix("dishes/") { outlines[path] = await Task.detached { FoodOutline(of: image) }.value }
                images[path] = image
            }
        }
        for member in feed.members { Gibberish.tune(member.id == feed.me ? Squeak.mine ?? member.squeak : member.squeak, of: member.id) }
        tune(feed.members, from: kitchen)
    }

    private func tune(_ members: [Member], from kitchen: any Kitchen) {
        for gone in voices.keys where !members.contains(where: { $0.id == gone && $0.sounds != nil }) {
            voices[gone] = nil
            Gibberish.learn(nil, of: gone)
        }
        for member in members {
            let who = member.id, paths = Syllable.all.compactMap { member.sounds?[$0] }
            guard Syllable.names.allSatisfy({ member.sounds?[$0] != nil }), voices[who] != paths, tuning.insert(who).inserted else { continue }
            Task {
                defer { tuning.remove(who) }
                var files: [URL] = []
                for path in paths { if let file = try? await file(path, from: kitchen) { files.append(file) } }
                let clips = await Task.detached { [files] in files.compactMap(Syllable.clip) }.value
                guard clips.count == paths.count else { return }
                voices[who] = paths
                Gibberish.learn(clips, of: who)
            }
        }
    }

    func tuned(_ who: String) async { for _ in 0..<Self.patience where tuning.contains(who) { try? await Task.sleep(for: .milliseconds(50)) } }

    func borrow(_ more: [String: String], for feed: Feed, from kitchen: any Kitchen) {
        borrowed = more
        stock(feed, from: kitchen)
    }

    private static func ready(_ data: Data) async -> UIImage? {
        guard let image = UIImage(data: data) else { return nil }
        let longest = max(image.size.width, image.size.height) * image.scale, fit = min(1, largest / longest)
        return await fit < 1 ? image.byPreparingThumbnail(ofSize: CGSize(width: image.size.width * fit, height: image.size.height * fit)) : image.byPreparingForDisplay()
    }

    func file(_ path: String, from kitchen: any Kitchen) async throws -> URL {
        let kept = spot(for: path)
        if FileManager.default.fileExists(atPath: kept.path()) { return kept }
        guard let link = links[path] else { throw Unreachable() }
        let data = try await kitchen.file(link)
        try FileManager.default.createDirectory(at: shelf, withIntermediateDirectories: true)
        try data.write(to: kept, options: .atomic)
        return kept
    }

    func empty() {
        images = [:]
        outlines = [:]
        borrowed = [:]
        voices.keys.forEach { Gibberish.learn(nil, of: $0) }
        voices = [:]
        try? FileManager.default.removeItem(at: shelf)
    }

    static func clear() { try? FileManager.default.removeItem(at: place) }

    private func throwOut(keeping paths: Set<String>) {
        let names = Set(paths.map { $0.replacing("/", with: "-") } + [Self.menu])
        for old in (try? FileManager.default.contentsOfDirectory(at: shelf, includingPropertiesForKeys: nil)) ?? [] where !names.contains(old.lastPathComponent) {
            try? FileManager.default.removeItem(at: old)
        }
    }
}
