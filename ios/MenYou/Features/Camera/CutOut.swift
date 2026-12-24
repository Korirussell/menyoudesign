import UIKit

struct Shot {
    let photo: UIImage
    var cutout: UIImage?
    var mask: CutMask?
    var found: CutMask?
    var things: Task<[CutMask], Never>?

    var blank: CutMask {
        let shrink = min(1, Double(CutMask.longest) / max(photo.size.width, photo.size.height))
        return CutMask(width: Int((photo.size.width * shrink).rounded()), height: Int((photo.size.height * shrink).rounded()))
    }

    func cut(to mask: CutMask) async -> Shot {
        await Task.detached(priority: .userInitiated) {
            Stopwatch.time("Done, off the main thread") {
                var shot = self
                let tidy = mask.withoutScraps()
                shot.mask = tidy
                shot.cutout = photo.cgImage.flatMap { tidy.cutOut(of: $0, side: CutOut.side) }.map { UIImage(cgImage: $0) }
                return shot
            }
        }.value
    }
}

enum CutOut {
    static let side = 800
    private static let longest = 1200.0

    static func warmUp() {
        Task.detached(priority: .utility) {
            Stopwatch.time("cut-out warm-up") { _ = draw(CGSize(width: 64, height: 64)) { UIColor.white.setFill(); UIRectFill(CGRect(x: 0, y: 0, width: 64, height: 64)) }.cgImage.map(FoundThings.init) }
        }
    }

    static func framed(_ raw: UIImage) async -> UIImage {
        await Task.detached(priority: .userInitiated) {
            Stopwatch.time("shrink the photo") {
                let window = CameraView.window, zoom = min(raw.size.width / window.width, raw.size.height / window.height)
                let scale = min(1, longest / (window.height * zoom)), size = CGSize(width: window.width * zoom * scale, height: window.height * zoom * scale)
                return draw(size) {
                    raw.draw(in: CGRect(x: (size.width - raw.size.width * scale) / 2, y: (size.height - raw.size.height * scale) / 2, width: raw.size.width * scale, height: raw.size.height * scale))
                }
            }
        }.value
    }

    static func make(from photo: UIImage) async -> Shot {
        await Task.detached(priority: .userInitiated) {
            guard let picture = photo.cgImage, let found = Stopwatch.time("find the food", { FoundThings(in: picture) }) else { return Shot(photo: photo) }
            var shot = Stopwatch.time("cut the food", { cut(photo, along: found.food) })
            shot.things = Task.detached(priority: .utility) { Stopwatch.time("cut the other things") { found.masks } }
            return shot
        }.value
    }

    static func snug(_ photo: UIImage, in kitchen: any Kitchen) async -> UIImage? {
        #if DEBUG
        if kitchen is SampleKitchen { return SampleKitchen.photo(of: .drink) }
        #endif
        let shot = await make(from: photo)
        guard let whole = shot.cutout?.cgImage, let shape = shot.found?.shape else { return nil }
        let side = Double(whole.width), spare = 1.03, size = CGSize(width: min(side, side * shape.width * spare), height: min(side, side * shape.height * spare))
        return whole.cropping(to: CGRect(x: (side - size.width) / 2, y: (side - size.height) / 2, width: size.width, height: size.height)).map { UIImage(cgImage: $0) }
    }

    static func cut(_ photo: UIImage, along food: CGImage?) -> Shot {
        var shot = Shot(photo: photo)
        guard let picture = photo.cgImage, let fine = CutMask(food, longest: Int(longest)), fine.kept > 0 else { return shot }
        shot.cutout = fine.cutOut(of: picture, side: side).map { UIImage(cgImage: $0) }
        shot.found = CutMask(food)
        shot.mask = shot.found
        return shot
    }

    private static func draw(_ size: CGSize, _ work: () -> Void) -> UIImage {
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        format.opaque = true
        return UIGraphicsImageRenderer(size: size, format: format).image { _ in work() }
    }
}
