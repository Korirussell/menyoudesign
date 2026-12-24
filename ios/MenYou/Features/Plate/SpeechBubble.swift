import SwiftUI

@MainActor
final class SpeechBubble: UIView {
    private static let side = 15.0, above = 9.0, unsaid = 0.35, letter = 18.0, biggest = 22.0, tight = -0.02, leading = 1.15
    private static let fill = UIColor { $0.userInterfaceStyle == .dark ? UIColor(Color(hex: 0xFBF1E4)) : UIColor(Color.pen) }
    private static let ink = UIColor { $0.userInterfaceStyle == .dark ? UIColor(Color.pen) : .white }
    private let label = UILabel()
    private var words: [String] = [], said = -1

    init() {
        super.init(frame: .zero)
        backgroundColor = Self.fill
        layer.cornerRadius = 24
        layer.cornerCurve = .continuous
        layer.shadowColor = UIColor(Color(hex: 0x280F00)).cgColor
        layer.shadowOpacity = 0.2
        layer.shadowRadius = 11
        layer.shadowOffset = CGSize(width: 0, height: 8)
        label.numberOfLines = 0
        addSubview(label)
        alpha = 0
        isUserInteractionEnabled = false
        isAccessibilityElement = true
        accessibilityIdentifier = "bubble"
    }

    required init?(coder: NSCoder) { fatalError() }

    func fill(_ words: [String], who: String) {
        self.words = words
        said = -1
        accessibilityLabel = "\(who): \(words.joined(separator: " "))"
        show(0)
    }

    func size(within widest: Double) -> CGSize {
        let room = label.sizeThatFits(CGSize(width: widest - Self.side * 2, height: .greatestFiniteMagnitude))
        return CGSize(width: room.width.rounded(.up) + Self.side * 2, height: max(room.height.rounded(.up) + Self.above * 2, 44))
    }

    func take(_ size: CGSize) {
        bounds.size = size
        layer.shadowPath = UIBezierPath(roundedRect: bounds, cornerRadius: 24).cgPath
        label.frame = bounds.insetBy(dx: Self.side, dy: Self.above)
    }

    func show(_ count: Int) {
        guard count != said else { return }
        said = count
        let font = UIFontMetrics.default.scaledFont(for: Archivo.cut(Self.letter, weight: 700), maximumPointSize: Self.biggest), lines = NSMutableParagraphStyle()
        lines.alignment = .center
        lines.minimumLineHeight = font.pointSize * Self.leading
        lines.maximumLineHeight = font.pointSize * Self.leading
        let text = NSMutableAttributedString()
        for (i, word) in words.enumerated() {
            text.append(NSAttributedString(string: (i > 0 ? " " : "") + word, attributes: [.font: font, .kern: font.pointSize * Self.tight, .foregroundColor: Self.ink.withAlphaComponent(i < count ? 1 : Self.unsaid), .paragraphStyle: lines]))
        }
        label.attributedText = text
    }

    func appear(scale: Double) {
        transform = CGAffineTransform(scaleX: scale * 0.8, y: scale * 0.8)
        UIView.animate(withDuration: 0.3, delay: 0, usingSpringWithDamping: 0.6, initialSpringVelocity: 0) {
            self.transform = CGAffineTransform(scaleX: scale, y: scale)
            self.alpha = 1
        }
    }

    func vanish() { UIView.animate(withDuration: 0.12) { self.alpha = 0 } }
}
