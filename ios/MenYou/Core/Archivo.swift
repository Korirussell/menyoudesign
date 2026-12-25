import SwiftUI

enum Archivo {
    private static let family = "Archivo", weightAxis = 0x77676874, widthAxis = 0x77647468
    private static let arrived = !UIFont.fontNames(forFamilyName: family).isEmpty

    nonisolated(unsafe) private static let kept = NSCache<NSString, UIFont>()

    static func giant(_ size: Double) -> UIFont { cut(size, weight: 900, width: 88) }

    static func cut(_ size: Double, weight: Double, width: Double = 100) -> UIFont {
        let name = "\(size) \(weight) \(width)" as NSString
        if let font = kept.object(forKey: name) { return font }
        let font = make(size, weight: weight, width: width)
        kept.setObject(font, forKey: name)
        return font
    }

    private static func make(_ size: Double, weight: Double, width: Double) -> UIFont {
        guard arrived else {
            let heft: UIFont.Weight = weight >= 900 ? .black : weight >= 700 ? .bold : weight >= 600 ? .semibold : .medium
            return .systemFont(ofSize: size, weight: heft)
        }
        let axes = [weightAxis: weight, widthAxis: width]
        return UIFont(descriptor: UIFontDescriptor(fontAttributes: [.family: family, UIFontDescriptor.AttributeName(rawValue: kCTFontVariationAttribute as String): axes]), size: size)
    }
}

extension String {
    static let looseGap = " \u{2009}"
    var loose: String { lowercased().split(whereSeparator: \.isWhitespace).joined(separator: Self.looseGap) }
}

extension Font {
    static func archivo(_ size: Double, _ weight: Double = 500) -> Font { Font(UIFontMetrics.default.scaledFont(for: Archivo.cut(size, weight: weight), maximumPointSize: size * 1.25)) }
}
