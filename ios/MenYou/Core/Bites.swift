import UIKit

struct Bite {
    let spot: CGPoint
    let side: Double
    let nibbles: [CGRect]
    var isShare = false
    private static let chews = 4.0

    func holes(_ gone: Double) -> [CGRect] {
        nibbles.enumerated().compactMap { i, nibble in
            let size = isShare ? min(1, max(0, (gone * (Double(nibbles.count) + Self.chews) - Double(i)) / Self.chews)) : gone
            return size > 0.03 ? nibble.insetBy(dx: nibble.width / 2 * (1 - size), dy: nibble.height / 2 * (1 - size)) : nil
        }
    }

    init(spot: CGPoint, side: Double, nibbles: [CGRect], isShare: Bool) { (self.spot, self.side, self.nibbles, self.isShare) = (spot, side, nibbles, isShare) }

    init(spot: CGPoint, side: Double, along edge: Double, radius: Double) {
        self.spot = spot
        self.side = side
        nibbles = [-1.0, 0, 1].map { i in
            let r = i == 0 ? radius * 1.1 : radius
            return CGRect(x: spot.x + cos(edge) * radius * 1.15 * i - r, y: spot.y + sin(edge) * radius * 1.15 * i - r, width: r * 2, height: r * 2)
        }
    }

    private static let photoEdge = [(1, 0.22), (0, 0.34), (1, 0.8), (0, 0.86), (0.3, 0), (0.68, 1), (0.7, 0), (0.32, 1)]

    static func photo(_ slot: Int, in size: CGSize, scale: Double) -> Bite {
        let (x, y) = photoEdge[slot % photoEdge.count]
        return Bite(spot: CGPoint(x: x * size.width, y: y * size.height), side: x < 0.5 ? -1 : 1, along: x == 0 || x == 1 ? .pi / 2 : 0, radius: 24 * scale)
    }
}

struct FoodOutline {
    struct Brim { let left, right, y: Double }
    private static let angles = [-38.0, 146, 34, -146, 90, -90, 0, 180].map { $0 * .pi / 180 }
    private static let slim = 0.72, sips = [(1, 0.06), (-1, 0.48), (1, 0.9), (-1, 0.02), (-1, 0.94), (1, 0.48), (-1, 0.25), (1, 0.27)], sipOut = 0.045
    static let gravy: UInt32 = 0xB5702E
    private let edges: [CGPoint], isTall: Bool
    let sauce: UInt32
    let brim: Brim
    private let filled: CGRect
    var floor: Double { filled.maxY }

    static let rough = FoodOutline()
    private init() {
        edges = Self.angles.map { CGPoint(x: 0.5 + 0.4 * cos($0), y: 0.5 + 0.4 * sin($0)) }
        isTall = false
        filled = CGRect(x: 0.1, y: 0.1, width: 0.8, height: 0.8)
        brim = Brim(left: 0.3, right: 0.7, y: 0.25)
        sauce = Self.gravy
    }

    init(of image: UIImage) {
        let side = 64
        var dots = [UInt8](repeating: 0, count: side * side * 4)
        dots.withUnsafeMutableBytes { memory in
            let page = CGContext(data: memory.baseAddress, width: side, height: side, bitsPerComponent: 8, bytesPerRow: side * 4, space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)
            guard let picture = image.cgImage else { return }
            let fit = Double(side) / Double(max(picture.width, picture.height)), w = Double(picture.width) * fit, h = Double(picture.height) * fit
            page?.draw(picture, in: CGRect(x: (Double(side) - w) / 2, y: (Double(side) - h) / 2, width: w, height: h))
        }
        sauce = Self.sauce(from: dots)
        let rows = (0..<side).map { y in (0..<side).filter { dots[(y * side + $0) * 4 + 3] > 128 } }, filled = rows.indices.filter { !rows[$0].isEmpty }, left = rows.compactMap(\.first).min() ?? 0, right = rows.compactMap(\.last).max() ?? side - 1, widest = rows.map(\.count).max() ?? 0
        let wide = Double(right - left + 1), high = filled.first ?? 0, low = filled.last ?? side - 1
        self.filled = CGRect(x: Double(left) / Double(side), y: Double(high) / Double(side), width: wide / Double(side), height: Double(low - high + 1) / Double(side))
        let top = filled.first { rows[$0].count * 2 > widest } ?? 0, wall = rows.isEmpty || filled.isEmpty ? 0..<1 : rows[top].first!..<rows[top].last! + 1
        brim = Brim(left: Double(wall.lowerBound) / Double(side), right: Double(wall.upperBound) / Double(side), y: Double(top) / Double(side))
        isTall = !filled.isEmpty && wide < Double(filled.count) * Self.slim
        guard !isTall else {
            let glass = filled.filter { rows[$0].count * 2 > widest }
            edges = Self.sips.map { way, down in
                let y = glass[Int(Double(glass.count - 1) * down)], x = way > 0 ? rows[y].last! + 1 : rows[y].first!
                return CGPoint(x: Double(x) / Double(side) + Double(way) * Self.sipOut, y: Double(y) / Double(side))
            }
            return
        }
        edges = Self.angles.map { angle in
            let reach = Swift.stride(from: 0.7, to: 0.1, by: -0.01).first { r in
                let x = Int((0.5 + r * cos(angle)) * Double(side)), y = Int((0.5 + r * sin(angle)) * Double(side))
                return (0..<side).contains(x) && (0..<side).contains(y) && dots[(y * side + x) * 4 + 3] > 128
            } ?? 0.35
            return CGPoint(x: 0.5 + reach * cos(angle), y: 0.5 + reach * sin(angle))
        }
    }

    private static func sauce(from dots: [UInt8]) -> UInt32 {
        var sum = (r: 0.0, g: 0.0, b: 0.0), weight = 0.0
        for i in Swift.stride(from: 0, to: dots.count, by: 4) where dots[i + 3] > 200 {
            let (r, g, b) = (Double(dots[i]), Double(dots[i + 1]), Double(dots[i + 2])), high = max(r, g, b), rich = high > 40 ? (high - min(r, g, b)) / high : 0
            guard rich > 0.45 else { continue }
            let w = rich * rich * rich
            sum = (sum.r + r * w, sum.g + g * w, sum.b + b * w)
            weight += w
        }
        guard weight > 5 else { return gravy }
        let high = max(sum.r, sum.g, sum.b), dim = min(1, 190 / (high / weight)) / weight
        return UInt32(sum.r * dim) << 16 | UInt32(sum.g * dim) << 8 | UInt32(sum.b * dim)
    }

    func food(on page: CGSize) -> CGRect { CGRect(x: filled.minX * page.width, y: filled.minY * page.height, width: filled.width * page.width, height: filled.height * page.height) }

    func bite(_ slot: Int, size: Double, scale: Double) -> Bite {
        let i = slot % edges.count, angle = isTall ? Self.sips[i].0 > 0 ? 0 : .pi : Self.angles[i]
        return Bite(spot: CGPoint(x: edges[i].x * size, y: edges[i].y * size), side: cos(angle) < 0 ? -1 : 1, along: angle + .pi / 2, radius: 16 * scale)
    }
}
