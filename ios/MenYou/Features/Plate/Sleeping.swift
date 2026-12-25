import SwiftUI

enum Sleeping {
    static let faint: Float = 0.5
    private static let greys = NSCache<CGImage, CGImage>()

    nonisolated static func grey(_ picture: CGImage) -> CGImage? {
        if let made = greys.object(forKey: picture) { return made }
        let size = CGSize(width: picture.width, height: picture.height), box = CGRect(origin: .zero, size: size), paper = UIGraphicsImageRendererFormat()
        paper.scale = 1
        let made = UIGraphicsImageRenderer(size: size, format: paper).image { page in
            UIImage(cgImage: picture).draw(in: box)
            UIColor.gray.setFill()
            page.fill(box, blendMode: .saturation)
            UIImage(cgImage: picture).draw(in: box, blendMode: .destinationIn, alpha: 1)
        }.cgImage
        if let made { greys.setObject(made, forKey: picture) }
        return made
    }

    @MainActor private static let letter = {
        let z = Text("z").font(Font(Archivo.giant(20)))
        let maker = ImageRenderer(content: ZStack {
            ForEach(0..<8) { i in z.foregroundStyle(.white).offset(x: cos(Double(i) * .pi / 4) * 1.6, y: sin(Double(i) * .pi / 4) * 1.6) }
            z.foregroundStyle(Color.pen)
        }.padding(2))
        maker.scale = 4
        return maker.cgImage
    }()

    @MainActor static func snores(still: Bool) -> CALayer {
        let cloud = StillLayer()
        cloud.frame = CGRect(x: 48, y: -26, width: 30, height: 34)
        for (i, spot) in [(4.0, 24.0, 0.62), (13, 14, 0.8), (23, 2, 1)].enumerated() {
            let z = StillLayer()
            z.contents = letter
            z.bounds.size = CGSize(width: 15, height: 24)
            z.position = CGPoint(x: spot.0, y: spot.1)
            z.setAffineTransform(CGAffineTransform(scaleX: spot.2, y: spot.2))
            cloud.addSublayer(z)
            guard !still else { continue }
            let breath = CAKeyframeAnimation(keyPath: "opacity")
            breath.values = [0, 1, 1, 0]
            breath.keyTimes = [0, 0.25, 0.7, 1]
            breath.duration = 2.4
            breath.repeatCount = .infinity
            breath.beginTime = CACurrentMediaTime() + Double(i) * 0.35
            breath.fillMode = .backwards
            z.add(breath, forKey: "breath")
        }
        return cloud
    }
}
