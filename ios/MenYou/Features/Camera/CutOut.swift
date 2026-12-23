import CoreImage
import UIKit
import Vision

struct Shot {
    let photo: UIImage
    let cutout: UIImage?
}

enum CutOut {
    private static let side = 800.0, longest = 1200.0

    static func make(from raw: UIImage) async -> Shot {
        await Task.detached(priority: .userInitiated) {
            let photo = framed(raw)
            return Shot(photo: photo, cutout: lift(photo))
        }.value
    }

    private static func framed(_ raw: UIImage) -> UIImage {
        let window = CameraView.window, zoom = min(raw.size.width / window.width, raw.size.height / window.height)
        let scale = min(1, longest / (window.height * zoom)), size = CGSize(width: window.width * zoom * scale, height: window.height * zoom * scale)
        return draw(size, opaque: true) {
            raw.draw(in: CGRect(x: (size.width - raw.size.width * scale) / 2, y: (size.height - raw.size.height * scale) / 2, width: raw.size.width * scale, height: raw.size.height * scale))
        }
    }

    private static func lift(_ photo: UIImage) -> UIImage? {
        guard let picture = photo.cgImage else { return nil }
        let request = VNGenerateForegroundInstanceMaskRequest(), handler = VNImageRequestHandler(cgImage: picture)
        guard (try? handler.perform([request])) != nil, let found = request.results?.first, let instance = middle(of: found),
              let pixels = try? found.generateMaskedImage(ofInstances: instance, from: handler, croppedToInstancesExtent: true) else { return nil }
        let food = CIImage(cvPixelBuffer: pixels)
        guard let cut = CIContext().createCGImage(food, from: food.extent) else { return nil }
        let scale = side / max(food.extent.width, food.extent.height), size = CGSize(width: food.extent.width * scale, height: food.extent.height * scale)
        return draw(CGSize(width: side, height: side), opaque: false) {
            UIImage(cgImage: cut).draw(in: CGRect(x: (side - size.width) / 2, y: (side - size.height) / 2, width: size.width, height: size.height))
        }
    }

    private static func middle(of found: VNInstanceMaskObservation) -> IndexSet? {
        let mask = found.instanceMask
        CVPixelBufferLockBaseAddress(mask, .readOnly)
        defer { CVPixelBufferUnlockBaseAddress(mask, .readOnly) }
        guard let dots = CVPixelBufferGetBaseAddress(mask)?.assumingMemoryBound(to: UInt8.self) else { return nil }
        let w = CVPixelBufferGetWidth(mask), h = CVPixelBufferGetHeight(mask), row = CVPixelBufferGetBytesPerRow(mask)
        var counts: [Int: Int] = [:]
        for y in h / 4..<h * 3 / 4 { for x in w / 4..<w * 3 / 4 { counts[Int(dots[y * row + x]), default: 0] += 1 } }
        counts[0] = nil
        return counts.max { $0.value < $1.value }.map { IndexSet(integer: $0.key) }
    }

    private static func draw(_ size: CGSize, opaque: Bool, _ work: () -> Void) -> UIImage {
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        format.opaque = opaque
        return UIGraphicsImageRenderer(size: size, format: format).image { _ in work() }
    }
}
