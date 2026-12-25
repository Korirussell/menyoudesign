import SwiftUI

extension Hat {
    var cloth: UInt32 { cloths[0] }
    fileprivate var cloths: [UInt32] {
        switch self {
        case .classic: [0xEFE3CF, 0xDDD0E8]
        case .tomato: [0xF0B4CB, 0xF0B09A]
        case .mango: [0xF4D888, 0xEFC27E]
        case .matcha: [0xC5D5A8, 0xDADB9E]
        case .blueberry: [0xAFCFE8, 0xA8D3CE]
        case .pepper: [0xCBC6C0, 0xBCC4CE]
        }
    }
}

extension Feed {
    func cloth(of who: String) -> UInt32 {
        guard let hat = members.first(where: { $0.id == who })?.hat else { return Cloth.plain }
        let sameHat = members.filter { $0.hat == hat }.firstIndex { $0.id == who } ?? 0
        return hat.cloths[sameHat % hat.cloths.count]
    }
}

struct Cloth: View {
    static let plain: UInt32 = 0xEFE3CF, gold: UInt32 = 0xF4D888
    private static let mocha: UInt32 = 0x3A271E, shownAtNight = 0.24
    let color: UInt32
    @Environment(\.colorScheme) private var scheme

    var body: some View {
        Color(hex: Self.shade(color, dark: scheme == .dark))
            .overlay { Image(uiImage: scheme == .dark ? Self.nightWeave : Self.dayWeave).resizable(resizingMode: .tile) }
    }

    static func shade(_ color: UInt32, dark: Bool) -> UInt32 {
        guard dark else { return color }
        return [16, 8, 0].reduce(0) { mixed, shift in
            let cloth = Double(color >> shift & 255), night = Double(mocha >> shift & 255)
            return mixed | UInt32(cloth * shownAtNight + night * (1 - shownAtNight)) << shift
        }
    }

    private static let dayWeave = weave(across: UIColor(white: 1, alpha: 0.13), down: UIColor(white: 0, alpha: 0.035))
    private static let nightWeave = weave(across: UIColor(white: 1, alpha: 0.05), down: UIColor(white: 0, alpha: 0.1))

    private static func weave(across: UIColor, down: UIColor) -> UIImage {
        let side = 128, gap = 4
        return UIGraphicsImageRenderer(size: CGSize(width: side, height: side)).image { page in
            for at in Swift.stride(from: 0, to: side, by: gap) {
                across.setFill()
                page.fill(CGRect(x: 0, y: at, width: side, height: 1), blendMode: .normal)
                down.setFill()
                page.fill(CGRect(x: at, y: 0, width: 1, height: side), blendMode: .normal)
            }
        }
    }
}

extension View {
    func onCloth(_ color: UInt32) -> some View { frame(maxWidth: .infinity, maxHeight: .infinity).background(Cloth(color: color).ignoresSafeArea()) }
    func clothBehindClock(_ color: UInt32) -> some View { overlay(alignment: .top) { Color.clear.frame(height: 0).background { Cloth(color: color).ignoresSafeArea(edges: .top) } } }
}
