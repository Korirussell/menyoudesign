import Accelerate
import CoreGraphics
import Foundation

struct CutMask: Equatable {
    static let longest = 600
    let width, height: Int
    private(set) var dots: [UInt8]
    private(set) var kept = 0.0
    private static let scrap = 0.02, solid = 128, faint = 64

    static func == (a: CutMask, b: CutMask) -> Bool { a.width == b.width && a.height == b.height && memcmp(a.dots, b.dots, a.dots.count) == 0 }

    init(width: Int, height: Int) {
        (self.width, self.height) = (width, height)
        dots = [UInt8](repeating: 0, count: width * height)
    }

    init?(_ picture: CGImage?, longest: Int = longest) {
        guard let picture else { return nil }
        let shrink = min(1, Double(longest) / Double(max(picture.width, picture.height)))
        self.init(width: Int((Double(picture.width) * shrink).rounded()), height: Int((Double(picture.height) * shrink).rounded()))
        draw { $0.draw(picture, in: $1) }
        weigh()
    }

    func has(_ x: Int, _ y: Int) -> Bool { (0..<width).contains(x) && (0..<height).contains(y) && dots[y * width + x] >= Self.solid }

    private mutating func draw(_ work: (CGContext, CGRect) -> Void) {
        let (w, h) = (width, height)
        dots.withUnsafeMutableBytes {
            guard let table = CGContext(data: $0.baseAddress, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w, space: CGColorSpaceCreateDeviceGray(), bitmapInfo: 0) else { return }
            table.interpolationQuality = .high
            work(table, CGRect(x: 0, y: 0, width: w, height: h))
        }
    }

    private var solids: Int {
        var counts = [vImagePixelCount](repeating: 0, count: 256), copy = dots
        copy.withUnsafeMutableBytes {
            var page = vImage_Buffer(data: $0.baseAddress, height: vImagePixelCount(height), width: vImagePixelCount(width), rowBytes: width)
            vImageHistogramCalculation_Planar8(&page, &counts, vImage_Flags(kvImageNoFlags))
        }
        return Int(counts[Self.solid...].reduce(0, +))
    }

    private mutating func weigh() { kept = Double(solids) / Double(max(1, dots.count)) }

    mutating func brush(along line: [CGPoint], radius: Double, adding: Bool) {
        guard let first = line.first else { return }
        draw { table, page in
            table.translateBy(x: 0, y: page.height)
            table.scaleBy(x: 1, y: -1)
            table.setLineCap(.round)
            table.setLineJoin(.round)
            for (extra, strength) in [(2.0, 0.4), (0.6, 1)] {
                table.setStrokeColor(gray: adding ? 1 : 0, alpha: strength)
                table.setLineWidth(radius * 2 + extra)
                table.addLines(between: line.count > 1 ? line : [first, CGPoint(x: first.x + 0.01, y: first.y)])
                table.strokePath()
            }
        }
        weigh()
    }

    mutating func toggle(_ thing: CutMask) {
        var shared = self
        shared.blend(thing, .darken)
        let removing = shared.solids * 2 > thing.solids
        blend(removing ? thing.inverted : thing, removing ? .darken : .lighten)
        weigh()
    }

    private mutating func blend(_ other: CutMask, _ mode: CGBlendMode) {
        guard let picture = other.picture else { return }
        draw {
            $0.setBlendMode(mode)
            $0.draw(picture, in: $1)
        }
    }

    private var inverted: CutMask {
        var other = self
        other.draw {
            $0.setBlendMode(.difference)
            $0.setFillColor(gray: 1, alpha: 1)
            $0.fill($1)
        }
        return other
    }

    func withoutScraps() -> CutMask {
        guard let small = CutMask(picture, longest: max(width, height) / 2) else { return self }
        let (w, h) = (small.width, small.height)
        var piece = [Int32](repeating: 0, count: w * h), sizes = [0], next: [Int] = []
        small.dots.withUnsafeBufferPointer { dots in piece.withUnsafeMutableBufferPointer { piece in
            func visit(_ i: Int) {
                guard dots[i] > Self.faint, piece[i] == 0 else { return }
                piece[i] = Int32(sizes.count)
                next.append(i)
            }
            for start in 0..<w * h where dots[start] > Self.faint && piece[start] == 0 {
                var size = 0
                visit(start)
                while let i = next.popLast() {
                    size += 1
                    let x = i % w
                    if x > 0 { visit(i - 1) }
                    if x < w - 1 { visit(i + 1) }
                    if i >= w { visit(i - w) }
                    if i < w * (h - 1) { visit(i + w) }
                }
                sizes.append(size)
            }
        } }
        let smallest = Self.scrap * Double(sizes.reduce(0, +)), stays = sizes.map { $0 > 0 && Double($0) >= smallest }
        guard stays.dropFirst().contains(false) else { return self }
        var gate = CutMask(width: w, height: h)
        for i in 0..<w * h where stays[Int(piece[i])] { gate.dots[i] = 255 }
        gate.grow()
        for i in 0..<w * h where piece[i] > 0 && !stays[Int(piece[i])] { gate.dots[i] = 0 }
        var tidy = self
        tidy.blend(gate, .darken)
        tidy.weigh()
        return tidy
    }

    private mutating func grow() {
        var from = dots
        let (w, h) = (width, height)
        from.withUnsafeMutableBytes { old in dots.withUnsafeMutableBytes { new in
            var a = vImage_Buffer(data: old.baseAddress, height: vImagePixelCount(h), width: vImagePixelCount(w), rowBytes: w)
            var b = vImage_Buffer(data: new.baseAddress, height: vImagePixelCount(h), width: vImagePixelCount(w), rowBytes: w)
            vImageMax_Planar8(&a, &b, nil, 0, 0, 3, 3, vImage_Flags(kvImageNoFlags))
        } }
    }

    private var box: CGRect? {
        let levels = vDSP.integerToFloatingPoint(dots, floatingPointType: Float.self)
        return levels.withUnsafeBufferPointer { levels in
            func peak(_ start: Int, _ step: Int, _ count: Int) -> Float {
                var top: Float = 0
                vDSP_maxv(levels.baseAddress! + start, step, &top, vDSP_Length(count))
                return top
            }
            let rows = 0..<height, columns = 0..<width
            guard let top = rows.first(where: { peak($0 * width, 1, width) > 20 }), let bottom = rows.last(where: { peak($0 * width, 1, width) > 20 }),
                  let left = columns.first(where: { peak($0, width, height) > 20 }), let right = columns.last(where: { peak($0, width, height) > 20 }) else { return nil }
            return CGRect(x: left, y: top, width: right - left + 1, height: bottom - top + 1)
        }
    }

    private var picture: CGImage? {
        CGDataProvider(data: Data(dots) as CFData).flatMap { CGImage(width: width, height: height, bitsPerComponent: 8, bitsPerPixel: 8, bytesPerRow: width, space: CGColorSpaceCreateDeviceGray(), bitmapInfo: [], provider: $0, decode: nil, shouldInterpolate: true, intent: .defaultIntent) }
    }

    var stencil: CGImage? {
        var copy = dots
        return copy.withUnsafeMutableBytes { CGContext(data: $0.baseAddress, width: width, height: height, bitsPerComponent: 8, bytesPerRow: width, space: CGColorSpaceCreateDeviceGray(), bitmapInfo: CGImageAlphaInfo.alphaOnly.rawValue)?.makeImage() }
    }

    var shape: CGSize? { box.map { CGSize(width: $0.width / max($0.width, $0.height), height: $0.height / max($0.width, $0.height)) } }

    func cutOut(of photo: CGImage, side: Int) -> CGImage? {
        guard let box, let paper = picture,
              let table = CGContext(data: nil, width: side, height: side, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return nil }
        let half = Double(side) / 2, scale = Double(side) / max(box.width, box.height)
        let whole = CGRect(x: half - box.midX * scale, y: half - (Double(height) - box.midY) * scale, width: Double(width) * scale, height: Double(height) * scale)
        table.interpolationQuality = .high
        table.clip(to: whole, mask: paper)
        table.draw(photo, in: whole)
        return table.makeImage()
    }
}
