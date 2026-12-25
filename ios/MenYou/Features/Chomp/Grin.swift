import CoreGraphics
import Foundation
import Vision

struct Grin: Codable, Equatable {
    let x, y, wide, tall, turn: Double
    private static let grown = 1.75, narrowest = 0.36, widest = 0.46, taller = 1.12, shortest = 0.27, tallest = 0.34, chin = 0.95, sure = Float(0.8)

    static func find(in face: CGImage) throws -> Grin? {
        let size = CGSize(width: face.width, height: face.height), page = CGRect(origin: .zero, size: size), ask = VNDetectFaceLandmarksRequest()
        guard let pen = CGContext(data: nil, width: face.width, height: face.height, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue) else { return nil }
        pen.setFillColor(gray: 0.8, alpha: 1)
        pen.fill(page)
        pen.draw(face, in: page)
        guard let photo = pen.makeImage() else { return nil }
        try VNImageRequestHandler(cgImage: photo).perform([ask])
        guard let marks = ask.results?.max(by: { $0.boundingBox.width < $1.boundingBox.width })?.landmarks, marks.confidence > sure,
              let dots = marks.outerLips?.pointsInImage(imageSize: size), let left = dots.min(by: { $0.x < $1.x }), let right = dots.max(by: { $0.x < $1.x }),
              let low = dots.map(\.y).min(), let high = dots.map(\.y).max(), right.x > left.x else { return nil }
        let tall = min(tallest, max(shortest, (high - low) / size.height * taller)), wide = min(widest, max(narrowest, (right.x - left.x) / size.width * grown))
        let y = 1 - (high + low) / 2 / size.height
        guard 0.5..<1 ~= y else { return nil }
        return Grin(x: (left.x + right.x) / 2 / size.width, y: min(y, chin - tall / 2), wide: wide, tall: tall, turn: -atan2(right.y - left.y, right.x - left.x))
    }
}
