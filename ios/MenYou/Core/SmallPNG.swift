import Compression
import CoreGraphics
import Foundation

enum SmallPNG {
    private static let colours = 256

    private struct Shade {
        var parts: SIMD4<Float>
        var weight: Float
    }

    static func data(of picture: CGImage?, longest: Int) async -> Data? {
        guard let picture else { return nil }
        return await Task.detached(priority: .userInitiated) { pack(picture, longest: longest) }.value
    }

    private static func pack(_ picture: CGImage, longest: Int) -> Data? {
        let shrink = min(1, Double(longest) / Double(max(picture.width, picture.height)))
        let width = max(1, Int(Double(picture.width) * shrink)), height = max(1, Int(Double(picture.height) * shrink))
        var pixels = [UInt8](repeating: 0, count: width * height * 4)
        guard let page = CGContext(data: &pixels, width: width, height: height, bitsPerComponent: 8, bytesPerRow: width * 4, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return nil }
        page.interpolationQuality = .high
        page.draw(picture, in: CGRect(x: 0, y: 0, width: width, height: height))
        let shades = pixels.withUnsafeBufferPointer { bytes in
            (0..<width * height).map { i -> SIMD4<Float> in
                let alpha = Float(bytes[i * 4 + 3])
                guard alpha > 3 else { return .zero }
                let full = 255 / alpha
                return SIMD4(min(255, Float(bytes[i * 4]) * full), min(255, Float(bytes[i * 4 + 1]) * full), min(255, Float(bytes[i * 4 + 2]) * full), alpha)
            }
        }
        let palette = palette(of: shades)
        return file(rows(shades, palette, width: width), palette, width: width, height: height)
    }

    private static func bin(_ shade: SIMD4<Float>) -> Int {
        let part = SIMD4<Int32>(shade.clamped(lowerBound: .zero, upperBound: SIMD4(repeating: 255)))
        return Int(part.x >> 3) << 13 | Int(part.y >> 3) << 8 | Int(part.z >> 3) << 3 | Int(part.w >> 5)
    }

    private static func palette(of shades: [SIMD4<Float>]) -> [SIMD4<Float>] {
        var bins = [Shade](repeating: Shade(parts: .zero, weight: 0), count: 1 << 18)
        for shade in shades where shade.w > 0 {
            let i = bin(shade)
            bins[i].parts += shade
            bins[i].weight += 1
        }
        let found = bins.filter { $0.weight > 0 }.map { Shade(parts: $0.parts / $0.weight, weight: $0.weight) }
        var boxes = found.isEmpty ? [] : [found]
        while boxes.count < colours - 1 {
            let spreads = boxes.map(spread)
            guard let widest = spreads.indices.max(by: { spreads[$0].worth < spreads[$1].worth }), spreads[widest].worth > 0 else { break }
            let side = spreads[widest].side, box = boxes[widest].sorted { $0.parts[side] < $1.parts[side] }
            let half = box.reduce(0) { $0 + $1.weight } / 2
            var sum: Float = 0, cut = 0
            while cut < box.count - 1, sum < half || cut == 0 {
                sum += box[cut].weight
                cut += 1
            }
            boxes[widest] = Array(box[..<cut])
            boxes.append(Array(box[cut...]))
        }
        return [.zero] + boxes.map { box in
            let weight = box.reduce(0) { $0 + $1.weight }
            return box.reduce(SIMD4<Float>.zero) { $0 + $1.parts * $1.weight } / weight
        }
    }

    private static func spread(_ box: [Shade]) -> (side: Int, worth: Float) {
        guard box.count > 1 else { return (0, 0) }
        let weight = box.reduce(0) { $0 + $1.weight }
        let middle = box.reduce(SIMD4<Float>.zero) { $0 + $1.parts * $1.weight } / weight
        let sway = box.reduce(SIMD4<Float>.zero) { $0 + ($1.parts - middle) * ($1.parts - middle) * $1.weight }
        let side = (0..<4).max { sway[$0] < sway[$1] }!
        return (side, sway[side])
    }

    private static func rows(_ shades: [SIMD4<Float>], _ palette: [SIMD4<Float>], width: Int) -> [UInt8] {
        var known = [Int16](repeating: -1, count: 1 << 18), out: [UInt8] = []
        out.reserveCapacity(shades.count + shades.count / width)
        var drift = [SIMD4<Float>](repeating: .zero, count: width + 2), next = drift
        for y in 0..<shades.count / width {
            out.append(0)
            for x in 0..<width {
                let shade = shades[y * width + x]
                guard shade.w > 0 else { out.append(0); continue }
                let wanted = shade + drift[x + 1], i = bin(wanted)
                if known[i] < 0 { known[i] = nearest(wanted, palette) }
                let pick = Int(known[i])
                out.append(UInt8(pick))
                var off = (wanted - palette[pick]).clamped(lowerBound: SIMD4(repeating: -24), upperBound: SIMD4(repeating: 24)) * 0.75
                off.w = 0
                drift[x + 2] += off * (7 / 16)
                next[x] += off * (3 / 16)
                next[x + 1] += off * (5 / 16)
                next[x + 2] += off * (1 / 16)
            }
            drift = next
            next = [SIMD4<Float>](repeating: .zero, count: width + 2)
        }
        return out
    }

    private static func nearest(_ shade: SIMD4<Float>, _ palette: [SIMD4<Float>]) -> Int16 {
        var best = 1, least = Float.infinity
        for i in palette.indices.dropFirst() {
            let gap = palette[i] - shade, far = (gap * gap).sum()
            if far < least { (best, least) = (i, far) }
        }
        return Int16(best)
    }

    private static func file(_ rows: [UInt8], _ palette: [SIMD4<Float>], width: Int, height: Int) -> Data? {
        var packed = [UInt8](repeating: 0, count: rows.count + 1024)
        let size = compression_encode_buffer(&packed, packed.count, rows, rows.count, nil, COMPRESSION_ZLIB)
        guard size > 0 else { return nil }
        let look = bytes(UInt32(width)) + bytes(UInt32(height)) + [8, 3, 0, 0, 0]
        let paint = palette.flatMap { [UInt8($0.x), UInt8($0.y), UInt8($0.z)] }
        var file = Data([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A])
        file += chunk("IHDR", look)
        file += chunk("PLTE", paint)
        file += chunk("tRNS", palette.map { UInt8($0.w) })
        file += chunk("IDAT", [0x78, 0x9C] + Array(packed[..<size]) + bytes(adler(rows)))
        return file + chunk("IEND", [])
    }

    private static func chunk(_ name: String, _ body: [UInt8]) -> Data {
        let named = Array(name.utf8) + body
        return Data(bytes(UInt32(body.count)) + named + bytes(crc(named)))
    }

    private static func bytes(_ n: UInt32) -> [UInt8] { withUnsafeBytes(of: n.bigEndian, Array.init) }

    private static func adler(_ bytes: [UInt8]) -> UInt32 {
        var a: UInt32 = 1, b: UInt32 = 0
        for byte in bytes {
            a = (a + UInt32(byte)) % 65521
            b = (b + a) % 65521
        }
        return b << 16 | a
    }

    private static let table: [UInt32] = (0..<256).map { n in
        var c = UInt32(n)
        for _ in 0..<8 { c = c & 1 == 1 ? 0xEDB88320 ^ (c >> 1) : c >> 1 }
        return c
    }

    private static func crc(_ bytes: [UInt8]) -> UInt32 { ~bytes.reduce(~UInt32(0)) { table[Int(($0 ^ UInt32($1)) & 0xFF)] ^ ($0 >> 8) } }
}
