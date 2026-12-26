import UIKit

@MainActor
final class Food {
    struct Mouthful { let bite: Bite; var gone = 0.0, goal = 0.0 }
    struct Glass: Equatable { let brim, floor: Double; let sharers: Int }
    nonisolated static let cutSize = CGSize(width: 236, height: 236), photoSize = CGSize(width: 312, height: 254)
    nonisolated private static let ghost = 0.3, dregs = 0.94, foam = 0.95
    private static let bitten = 26.0, shared = 11.0, returns = 13.0, chunks = 5
    let layer = StillLayer()
    var table = 0
    var glass: Glass? { didSet { if glass != oldValue { drawn = nil } } }
    private(set) var bites: [String: Mouthful] = [:]
    var isServed: Bool { picture != nil }
    private var picture: CGImage?, baked: (who: [String], food: CGImage)?
    private var bounce = 0.0, speed = 0.0, drawn: [Double]?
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
            baked = nil
            drawn = nil
            draw()
        }
    }

    func mark(_ who: String, _ bite: Bite) {
        let old = bites[who]
        if old?.bite.nibbles != bite.nibbles { (baked, drawn) = (nil, nil) }
        bites[who] = Mouthful(bite: bite, gone: old?.gone ?? 0, goal: old?.goal ?? 0)
    }

    func eat(_ who: String, _ eaten: Bool, now: Bool = false) {
        bites[who]?.goal = eaten ? 1 : 0
        if now { bites[who]?.gone = eaten ? 1 : 0 }
    }

    func isMissing(_ who: String) -> Bool { bites[who]?.goal == 1 }
    var left: [String] { bites.filter { $0.value.goal == 0 }.map(\.key) }

    func fade(_ eaters: [String], _ eaten: Bool = true) {
        for who in eaters { eat(who, eaten, now: true) }
        let fade = CATransition()
        fade.type = .fade
        fade.duration = 0.6
        layer.add(fade, forKey: "fade")
        draw()
    }

    func keep(_ eaters: [String]) { bites = bites.filter { eaters.contains($0.key) } }

    func kick(_ by: Double) { speed += by }

    func tick(_ dt: Double, still: Bool = false) {
        for (who, mouthful) in bites where mouthful.gone != mouthful.goal {
            let pace = mouthful.goal > 0 ? mouthful.bite.isShare ? Self.shared : Self.bitten : Self.returns, next = mouthful.gone + (mouthful.goal - mouthful.gone) * min(1, dt * pace)
            bites[who]?.gone = still || abs(next - mouthful.goal) < 0.02 ? mouthful.goal : next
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
        let eaten = bites.sorted { $0.key < $1.key }, state = eaten.map(\.value.gone)
        guard let picture, state != drawn else { return }
        drawn = state
        if let glass { return layer.contents = Self.drunk(sheet(picture), glass, gone: min(1, eaten.filter(\.value.bite.isShare).reduce(0) { $0 + $1.value.gone } / Double(glass.sharers)), size: size, sharpness: sharpness).cgImage }
        let done = eaten.filter { $0.value.gone == 1 }, chewing = eaten.filter { $0.value.gone > 0 && $0.value.gone < 1 }.flatMap { $0.value.bite.holes($0.value.gone) }
        if baked?.who != done.map(\.key) {
            let holes = done.flatMap { $0.value.bite.holes(1) }
            let isGone = table > 0 && done.filter(\.value.bite.isShare).count == table
            baked = Self.picture(sheet(picture), nibbles: isGone ? [CGRect(origin: .zero, size: size).insetBy(dx: -size.width, dy: -size.height)] : holes, size: size, sharpness: sharpness).cgImage.map { (done.map(\.key), $0) }
        }
        guard let left = baked?.food else { return }
        layer.contents = chewing.isEmpty ? left : Self.picture(sheet(left), nibbles: chewing, size: size, sharpness: sharpness).cgImage
    }

    func pieces(of who: String, within food: CGRect) async -> [GivenBack.Piece] {
        guard let picture, let bite = bites[who]?.bite else { return [] }
        let nibbles = bite.nibbles.filter(food.intersects).sorted { $0.midY < $1.midY }, many = max(1, Int((Double(nibbles.count) / Double(Self.chunks)).rounded(.up)))
        let chunks = stride(from: 0, to: nibbles.count, by: many).map { Array(nibbles[$0..<min(nibbles.count, $0 + many)]) }, whole = sheet(picture), sharpness = sharpness, corner = CGPoint(x: layer.position.x - size.width / 2, y: layer.position.y - size.height / 2)
        return await Task.detached(priority: .userInitiated) {
            chunks.compactMap { chunk in
                let place = chunk.reduce(CGRect.null) { $0.union($1) }.intersection(food)
                return Self.cut(chunk, from: whole, place: place, sharpness: sharpness).map { GivenBack.Piece(picture: $0, place: place.offsetBy(dx: corner.x, dy: corner.y)) }
            }
        }.value
    }

    nonisolated private static func cut(_ nibbles: [CGRect], from food: UIImage, place: CGRect, sharpness: Double) -> CGImage? {
        let paper = UIGraphicsImageRendererFormat()
        paper.scale = sharpness
        return UIGraphicsImageRenderer(size: place.size, format: paper).image { page in
            page.cgContext.translateBy(x: -place.minX, y: -place.minY)
            for nibble in nibbles { page.cgContext.addEllipse(in: nibble) }
            page.cgContext.clip()
            food.draw(at: .zero)
        }.cgImage
    }

    private func sheet(_ picture: CGImage) -> UIImage { UIImage(cgImage: picture, scale: sharpness, orientation: .up) }

    nonisolated static func plain(_ image: UIImage, size: CGSize, fills: Bool, sharpness: Double) -> UIImage {
        let paper = UIGraphicsImageRendererFormat()
        paper.scale = sharpness
        let fit = (fills ? max : min)(size.width / image.size.width, size.height / image.size.height), w = image.size.width * fit, h = image.size.height * fit
        return UIGraphicsImageRenderer(size: size, format: paper).image { _ in image.draw(in: CGRect(x: (size.width - w) / 2, y: (size.height - h) / 2, width: w, height: h)) }
    }

    nonisolated static func picture(_ food: UIImage, nibbles: [CGRect], size: CGSize, sharpness: Double) -> UIImage {
        guard !nibbles.isEmpty else { return food }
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

    nonisolated static func drunk(_ drink: UIImage, _ glass: Glass, gone: Double, size: CGSize, sharpness: Double) -> UIImage {
        guard gone > 0 else { return drink }
        let paper = UIGraphicsImageRendererFormat(), top = glass.brim * size.height, level = top + (glass.floor * size.height * dregs - top) * gone
        paper.scale = sharpness
        return UIGraphicsImageRenderer(size: size, format: paper).image { page in
            drink.draw(at: .zero, blendMode: .normal, alpha: ghost)
            page.cgContext.clip(to: [CGRect(x: 0, y: 0, width: size.width, height: top * foam), CGRect(x: 0, y: level, width: size.width, height: size.height)])
            drink.draw(at: .zero)
        }
    }
}

extension Dish {
    func glass(in feed: Feed?, _ outline: FoodOutline?) -> Food.Glass? {
        guard isDrink, isCutout, let outline, let sharers = feed.map({ sharers(in: $0).count }), sharers >= Share.fewest else { return nil }
        return Food.Glass(brim: outline.brim.y, floor: outline.floor, sharers: sharers)
    }
}
