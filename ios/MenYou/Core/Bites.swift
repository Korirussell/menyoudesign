import UIKit

struct Bite {
    let spot: CGPoint
    let side: Double
    let nibbles: [CGRect]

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
    private static let angles = [-38.0, 146, 34, -146, 90, -90, 0, 180].map { $0 * .pi / 180 }
    private let edges: [CGPoint]

    static let rough = FoodOutline()
    private init() { edges = Self.angles.map { CGPoint(x: 0.5 + 0.4 * cos($0), y: 0.5 + 0.4 * sin($0)) } }

    init(of image: UIImage) {
        let side = 64
        var dots = [UInt8](repeating: 0, count: side * side * 4)
        dots.withUnsafeMutableBytes { memory in
            let page = CGContext(data: memory.baseAddress, width: side, height: side, bitsPerComponent: 8, bytesPerRow: side * 4, space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)
            if let picture = image.cgImage { page?.draw(picture, in: CGRect(x: 0, y: 0, width: side, height: side)) }
        }
        edges = Self.angles.map { angle in
            let reach = Swift.stride(from: 0.7, to: 0.1, by: -0.01).first { r in
                let x = Int((0.5 + r * cos(angle)) * Double(side)), y = Int((0.5 + r * sin(angle)) * Double(side))
                return (0..<side).contains(x) && (0..<side).contains(y) && dots[(y * side + x) * 4 + 3] > 128
            } ?? 0.35
            return CGPoint(x: 0.5 + reach * cos(angle), y: 0.5 + reach * sin(angle))
        }
    }

    func bite(_ slot: Int, size: Double, scale: Double) -> Bite {
        let i = slot % edges.count, angle = Self.angles[i]
        return Bite(spot: CGPoint(x: edges[i].x * size, y: edges[i].y * size), side: cos(angle) < 0 ? -1 : 1, along: angle + .pi / 2, radius: 16 * scale)
    }
}
