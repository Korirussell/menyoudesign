import CoreGraphics
import Foundation

struct CutMask: Equatable {
    let width, height: Int
    private(set) var dots: [UInt8]
    private static let softEdge = 3.0

    init(width: Int, height: Int, dots: [UInt8]? = nil) {
        (self.width, self.height) = (width, height)
        self.dots = dots ?? [UInt8](repeating: 0, count: width * height)
    }

    init?(_ picture: CGImage) {
        let (w, h) = (picture.width, picture.height)
        var dots = [UInt8](repeating: 0, count: w * h)
        let drawn = dots.withUnsafeMutableBytes { space in
            guard let table = CGContext(data: space.baseAddress, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w, space: CGColorSpaceCreateDeviceGray(), bitmapInfo: 0) else { return false }
            table.draw(picture, in: CGRect(x: 0, y: 0, width: w, height: h))
            return true
        }
        guard drawn else { return nil }
        self.init(width: w, height: h, dots: dots)
    }

    var kept: Double {
        let some = stride(from: 0, to: dots.count, by: 37)
        return Double(some.count { dots[$0] > 127 }) / Double(max(1, dots.count / 37))
    }
    func has(_ x: Int, _ y: Int) -> Bool { (0..<width).contains(x) && (0..<height).contains(y) && dots[y * width + x] > 127 }

    func share(of part: CGRect) -> Double {
        var count = 0
        for y in Int(part.minY * Double(height))..<Int(part.maxY * Double(height)) { for x in Int(part.minX * Double(width))..<Int(part.maxX * Double(width)) where dots[y * width + x] > 127 { count += 1 } }
        return Double(count) / Double(max(1, dots.count))
    }

    mutating func brush(from a: CGPoint, to b: CGPoint, radius: Double, adding: Bool) {
        let far = radius + Self.softEdge, dx = b.x - a.x, dy = b.y - a.y, long = max(dx * dx + dy * dy, 0.0001)
        let left = max(0, Int(min(a.x, b.x) - far)), right = min(width - 1, Int(max(a.x, b.x) + far)), top = max(0, Int(min(a.y, b.y) - far)), bottom = min(height - 1, Int(max(a.y, b.y) + far))
        guard left <= right, top <= bottom else { return }
        for y in top...bottom { for x in left...right {
            let along = min(1, max(0, ((Double(x) - a.x) * dx + (Double(y) - a.y) * dy) / long))
            let away = hypot(Double(x) - a.x - along * dx, Double(y) - a.y - along * dy)
            let paint = UInt8(255 * min(1, max(0, (far - away) / Self.softEdge)))
            let i = y * width + x
            dots[i] = adding ? max(dots[i], paint) : min(dots[i], 255 - paint)
        } }
    }

    mutating func toggle(_ thing: CutMask) {
        let mine = thing.dots.indices.filter { thing.dots[$0] > 127 }, on = mine.count { dots[$0] > 127 }
        let removing = on * 2 > mine.count
        for i in dots.indices { dots[i] = removing ? min(dots[i], 255 - thing.dots[i]) : max(dots[i], thing.dots[i]) }
    }

    var box: CGRect? {
        var left = width, right = -1, top = height, bottom = -1
        for y in 0..<height { for x in 0..<width where dots[y * width + x] > 20 { (left, right, top, bottom) = (min(left, x), max(right, x), min(top, y), max(bottom, y)) } }
        return right < 0 ? nil : CGRect(x: left, y: top, width: right - left + 1, height: bottom - top + 1)
    }

    var stencil: CGImage? {
        var copy = dots
        return copy.withUnsafeMutableBytes { CGContext(data: $0.baseAddress, width: width, height: height, bitsPerComponent: 8, bytesPerRow: width, space: CGColorSpaceCreateDeviceGray(), bitmapInfo: CGImageAlphaInfo.alphaOnly.rawValue)?.makeImage() }
    }

    func cutOut(of photo: CGImage, side: Int) -> CGImage? {
        guard let box, let bytes = CGDataProvider(data: Data(dots) as CFData),
              let paper = CGImage(width: width, height: height, bitsPerComponent: 8, bitsPerPixel: 8, bytesPerRow: width, space: CGColorSpaceCreateDeviceGray(), bitmapInfo: [], provider: bytes, decode: nil, shouldInterpolate: true, intent: .defaultIntent),
              let table = CGContext(data: nil, width: side, height: side, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return nil }
        let half = Double(side) / 2, scale = Double(side) / max(box.width, box.height)
        let whole = CGRect(x: half - box.midX * scale, y: half - (Double(height) - box.midY) * scale, width: Double(width) * scale, height: Double(height) * scale)
        table.interpolationQuality = .high
        table.clip(to: whole, mask: paper)
        table.draw(photo, in: whole)
        return table.makeImage()
    }
}
