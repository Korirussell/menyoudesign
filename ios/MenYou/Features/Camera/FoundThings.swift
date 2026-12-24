import CoreImage
import Vision

struct FoundThings: @unchecked Sendable {
    private let handler: VNImageRequestHandler
    private let seen: VNInstanceMaskObservation
    private static let most = 8, middle = CGRect(x: 0.25, y: 0.25, width: 0.5, height: 0.5)

    init?(in photo: CGImage) {
        let request = VNGenerateForegroundInstanceMaskRequest()
        handler = VNImageRequestHandler(cgImage: photo)
        guard (try? handler.perform([request])) != nil, let seen = request.results?.first, !seen.allInstances.isEmpty else { return nil }
        self.seen = seen
    }

    private var instances: [Int] { Array(seen.allInstances.prefix(Self.most)) }

    var food: CGImage? {
        let map = seen.instanceMask
        guard CVPixelBufferGetPixelFormatType(map) == kCVPixelFormatType_OneComponent8 else { return nil }
        CVPixelBufferLockBaseAddress(map, .readOnly)
        defer { CVPixelBufferUnlockBaseAddress(map, .readOnly) }
        guard let dots = CVPixelBufferGetBaseAddress(map)?.assumingMemoryBound(to: UInt8.self) else { return nil }
        let wide = Double(CVPixelBufferGetWidth(map)), high = Double(CVPixelBufferGetHeight(map)), row = CVPixelBufferGetBytesPerRow(map)
        var counts = [Int](repeating: 0, count: 256)
        for y in Int(Self.middle.minY * high)..<Int(Self.middle.maxY * high) { for x in Int(Self.middle.minX * wide)..<Int(Self.middle.maxX * wide) { counts[Int(dots[y * row + x])] += 1 } }
        return instances.max { counts[$0] < counts[$1] }.flatMap { counts[$0] > 0 ? cut($0) : nil }
    }

    var masks: [CutMask] { instances.compactMap { one in autoreleasepool { CutMask(cut(one)) } } }

    private func cut(_ one: Int) -> CGImage? {
        guard let pixels = try? seen.generateScaledMaskForImage(forInstances: IndexSet(integer: one), from: handler) else { return nil }
        let mask = CIImage(cvPixelBuffer: pixels)
        return Self.kitchen.createCGImage(mask, from: mask.extent, format: .L8, colorSpace: CGColorSpaceCreateDeviceGray())
    }

    private static let kitchen = CIContext()
}
