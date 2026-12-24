import UIKit

@MainActor
final class Food {
    struct Mouthful { let bite: Bite; var gone = 0.0, goal = 0.0 }
    nonisolated static let cutSize = CGSize(width: 236, height: 236), photoSize = CGSize(width: 312, height: 254)
    let layer = StillLayer()
    private(set) var bites: [Int: Mouthful] = [:]
    var isServed: Bool { picture != nil }
    private var picture: CGImage?
    private var bounce = 0.0, speed = 0.0, drawn: [Double] = []
    private let fills: Bool
    private let sharpness: Double
    var size: CGSize { fills ? Self.photoSize : Self.cutSize }

    init(fills: Bool, middle: CGPoint, sharpness: Double) {
        self.fills = fills
        self.sharpness = sharpness
        layer.bounds.size = size
        layer.position = middle
        if fills {
            layer.cornerRadius = 10
            layer.masksToBounds = true
        }
    }

    func serve(_ image: UIImage) {
        let size = size, fills = fills, scale = sharpness
        Task {
            picture = await Task.detached(priority: .userInitiated) { Self.plain(image, size: size, fills: fills, sharpness: scale) }.value.cgImage
            drawn = []
            draw()
        }
    }

    func mark(_ slot: Int, _ bite: Bite) {
        let old = bites[slot]
        bites[slot] = Mouthful(bite: bite, gone: old?.gone ?? 0, goal: old?.goal ?? 0)
    }

    func eat(_ slot: Int, _ eaten: Bool, now: Bool = false) {
        bites[slot]?.goal = eaten ? 1 : 0
        if now { bites[slot]?.gone = eaten ? 1 : 0 }
    }

    func trim(to count: Int) { bites = bites.filter { $0.key < count } }

    func kick(_ by: Double) { speed += by }

    func tick(_ dt: Double, still: Bool = false) {
        for (slot, bite) in bites where bite.gone != bite.goal {
            let next = bite.gone + (bite.goal - bite.gone) * min(1, dt * (bite.goal > 0 ? 26 : 13))
            bites[slot]?.gone = still || abs(next - bite.goal) < 0.02 ? bite.goal : next
        }
        if bounce != 0 || speed != 0 {
            speed += (-bounce * 420 - speed * 15) * dt
            bounce += speed * dt
            if abs(bounce) < 0.0005, abs(speed) < 0.01 { (bounce, speed) = (0, 0) }
            layer.setAffineTransform(still ? .identity : CGAffineTransform(scaleX: 1 + bounce, y: 1 - bounce * 0.8))
        }
        draw()
    }

    private func draw() {
        let state: [Double] = bites.sorted { $0.key < $1.key }.flatMap { (_, eaten) -> [Double] in [eaten.gone, eaten.bite.nibbles[0].width] }
        guard let picture, state != drawn else { return }
        drawn = state
        let nibbles = bites.values.filter { $0.gone > 0.03 }.flatMap { eaten in
            eaten.bite.nibbles.map { $0.insetBy(dx: $0.width / 2 * (1 - eaten.gone), dy: $0.height / 2 * (1 - eaten.gone)) }
        }
        guard !nibbles.isEmpty else { layer.contents = picture; return }
        layer.contents = Self.picture(UIImage(cgImage: picture, scale: sharpness, orientation: .up), nibbles: nibbles, size: size, sharpness: sharpness).cgImage
    }

    nonisolated static func plain(_ image: UIImage, size: CGSize, fills: Bool, sharpness: Double) -> UIImage {
        let paper = UIGraphicsImageRendererFormat()
        paper.scale = sharpness
        let fit = (fills ? max : min)(size.width / image.size.width, size.height / image.size.height), w = image.size.width * fit, h = image.size.height * fit
        return UIGraphicsImageRenderer(size: size, format: paper).image { _ in image.draw(in: CGRect(x: (size.width - w) / 2, y: (size.height - h) / 2, width: w, height: h)) }
    }

    nonisolated static func picture(_ food: UIImage, nibbles: [CGRect], size: CGSize, sharpness: Double) -> UIImage {
        let paper = UIGraphicsImageRendererFormat()
        paper.scale = sharpness
        return UIGraphicsImageRenderer(size: size, format: paper).image { page in
            let pen = page.cgContext
            food.draw(at: .zero)
            pen.setBlendMode(.sourceAtop)
            pen.setStrokeColor(UIColor(white: 0.1, alpha: 1).cgColor)
            pen.setLineWidth(5)
            for nibble in nibbles { pen.strokeEllipse(in: nibble) }
            pen.setBlendMode(.clear)
            for nibble in nibbles { pen.fillEllipse(in: nibble) }
        }
    }
}
