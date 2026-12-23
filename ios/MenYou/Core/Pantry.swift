import SwiftUI

@Observable @MainActor
final class Pantry {
    private(set) var images: [String: UIImage] = [:]
    private(set) var outlines: [String: FoodOutline] = [:]
    @ObservationIgnored private var links: [String: String] = [:]
    @ObservationIgnored private var loading: Set<String> = []
    private static let shelf = URL.cachesDirectory.appending(path: "kitchen-files")

    func stock(_ feed: Feed, from kitchen: any Kitchen) {
        links = feed.links
        let wanted = feed.files
        images = images.filter { wanted.contains($0.key) }
        throwOut(keeping: Set(wanted + feed.dishes.flatMap { $0.reviews.flatMap(\.thread).compactMap(\.recording) }))
        for path in wanted where images[path] == nil && loading.insert(path).inserted {
            Task {
                defer { loading.remove(path) }
                guard let data = try? await Data(contentsOf: file(path, from: kitchen)), let image = await UIImage(data: data)?.byPreparingForDisplay() else { return }
                if path.hasSuffix(".png"), path.hasPrefix("dishes/") { outlines[path] = await Task.detached { FoodOutline(of: image) }.value }
                images[path] = image
            }
        }
    }

    func file(_ path: String, from kitchen: any Kitchen) async throws -> URL {
        let kept = Self.shelf.appending(path: path.replacing("/", with: "-"))
        if FileManager.default.fileExists(atPath: kept.path()) { return kept }
        guard let link = links[path] else { throw Unreachable() }
        let data = try await kitchen.file(link)
        try FileManager.default.createDirectory(at: Self.shelf, withIntermediateDirectories: true)
        try data.write(to: kept, options: .atomic)
        return kept
    }

    func empty() {
        images = [:]
        outlines = [:]
        Self.clear()
    }

    static func clear() { try? FileManager.default.removeItem(at: shelf) }

    private func throwOut(keeping paths: Set<String>) {
        let names = Set(paths.map { $0.replacing("/", with: "-") })
        for old in (try? FileManager.default.contentsOfDirectory(at: Self.shelf, includingPropertiesForKeys: nil)) ?? [] where !names.contains(old.lastPathComponent) {
            try? FileManager.default.removeItem(at: old)
        }
    }
}
