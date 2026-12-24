import SwiftUI

@MainActor
final class SpeechBubble: UIView {
    private static let widest = 262.0, side = 15.0, above = 9.0, unsaid = 0.16
    private let label = UILabel()
    private var words: [String] = [], said = -1

    init() {
        super.init(frame: .zero)
        backgroundColor = .white
        layer.cornerRadius = 20
        layer.cornerCurve = .continuous
        layer.borderWidth = 1.5
        layer.borderColor = UIColor(Color.pen).cgColor
        label.numberOfLines = 0
        addSubview(label)
        alpha = 0
        isUserInteractionEnabled = false
        isAccessibilityElement = true
    }

    required init?(coder: NSCoder) { fatalError() }

    func fill(_ words: [String], who: String) {
        self.words = words
        said = -1
        accessibilityLabel = "\(who): \(words.joined(separator: " "))"
        show(0)
        let room = label.sizeThatFits(CGSize(width: Self.widest - Self.side * 2, height: .greatestFiniteMagnitude))
        bounds.size = CGSize(width: room.width.rounded(.up) + Self.side * 2, height: room.height.rounded(.up) + Self.above * 2)
        label.frame = CGRect(x: Self.side, y: Self.above, width: room.width.rounded(.up), height: room.height.rounded(.up))
    }

    func show(_ count: Int) {
        guard count != said else { return }
        said = count
        let lines = NSMutableParagraphStyle()
        lines.alignment = .center
        lines.lineSpacing = 1.5
        let text = NSMutableAttributedString()
        for (i, word) in words.enumerated() {
            text.append(NSAttributedString(string: (i > 0 ? " " : "") + word, attributes: [.font: UIFontMetrics.default.scaledFont(for: Archivo.cut(16, weight: 500), maximumPointSize: 20), .foregroundColor: UIColor(Color.pen).withAlphaComponent(i < count ? 1 : Self.unsaid), .paragraphStyle: lines]))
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
