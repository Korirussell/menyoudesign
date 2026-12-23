import CoreImage
import UIKit
import Vision

struct Shot {
    let photo: UIImage
    var cutout: UIImage?
    var things: [CutMask] = []
    var mask: CutMask?
    var found: CutMask?

    var blank: CutMask { CutMask(width: Int(photo.size.width * photo.scale), height: Int(photo.size.height * photo.scale)) }

    func cut(to mask: CutMask) -> Shot {
        var shot = self
        shot.mask = mask
        shot.cutout = photo.cgImage.flatMap { mask.cutOut(of: $0, side: CutOut.side) }.map { UIImage(cgImage: $0) }
        return shot
    }
}

enum CutOut {
    static let side = 800
    private static let longest = 1200.0, most = 8

    static func make(from raw: UIImage) async -> Shot {
        await Task.detached(priority: .userInitiated) {
            let photo = framed(raw)
            return shot(photo, things: things(in: photo))
        }.value
    }

    private static func framed(_ raw: UIImage) -> UIImage {
        let window = CameraView.window, zoom = min(raw.size.width / window.width, raw.size.height / window.height)
        let scale = min(1, longest / (window.height * zoom)), size = CGSize(width: window.width * zoom * scale, height: window.height * zoom * scale)
        return draw(size, opaque: true) {
            raw.draw(in: CGRect(x: (size.width - raw.size.width * scale) / 2, y: (size.height - raw.size.height * scale) / 2, width: raw.size.width * scale, height: raw.size.height * scale))
        }
    }

    static func shot(_ photo: UIImage, things: [CutMask]) -> Shot {
        let plain = Shot(photo: photo, things: things), middle = CGRect(x: 0.25, y: 0.25, width: 0.5, height: 0.5)
        guard let food = things.max(by: { $0.share(of: middle) < $1.share(of: middle) }), food.share(of: middle) > 0 else { return plain }
        var shot = plain.cut(to: food)
        shot.found = food
        return shot
    }

    private static func things(in photo: UIImage) -> [CutMask] {
        guard let picture = photo.cgImage else { return [] }
        let request = VNGenerateForegroundInstanceMaskRequest(), handler = VNImageRequestHandler(cgImage: picture), kitchen = CIContext()
        guard (try? handler.perform([request])) != nil, let found = request.results?.first else { return [] }
        return found.allInstances.prefix(most).compactMap { one in
            guard let pixels = try? found.generateScaledMaskForImage(forInstances: IndexSet(integer: one), from: handler) else { return nil }
            let mask = CIImage(cvPixelBuffer: pixels)
            return kitchen.createCGImage(mask, from: mask.extent, format: .L8, colorSpace: CGColorSpaceCreateDeviceGray()).flatMap(CutMask.init)
        }
    }

    private static func draw(_ size: CGSize, opaque: Bool, _ work: () -> Void) -> UIImage {
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        format.opaque = opaque
        return UIGraphicsImageRenderer(size: size, format: format).image { _ in work() }
    }
}
