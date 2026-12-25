import UIKit

@MainActor
final class Fangs {
    private static let gums = UIColor(red: 0.33, green: 0.07, blue: 0.09, alpha: 1).cgColor, across = 4, upper = 0.4, lower = 0.32, edge = 1.5
    let layer = StillLayer()
    private let hole = CAShapeLayer(), rim = CAShapeLayer(), top = CAShapeLayer(), bottom = CAShapeLayer(), inside = StillLayer(), turn: Double, tall: Double

    init(_ grin: Grin, on head: CGSize) {
        let size = CGSize(width: grin.wide * head.width, height: grin.tall * head.height), box = CGRect(origin: .zero, size: size)
        let lips = UIBezierPath(roundedRect: box, byRoundingCorners: .allCorners, cornerRadii: CGSize(width: size.width * 0.42, height: size.height * 0.46)).cgPath, mask = CAShapeLayer()
        (turn, tall) = (grin.turn, size.height)
        layer.anchorPoint = CGPoint(x: 0.5, y: 0)
        layer.bounds.size = size
        layer.position = CGPoint(x: grin.x * head.width, y: grin.y * head.height - size.height / 2)
        hole.path = lips
        hole.fillColor = Self.gums
        mask.path = lips
        inside.frame = box
        inside.mask = mask
        rim.path = lips
        rim.fillColor = nil
        rim.lineWidth = Self.edge * 1.3
        top.path = Self.row(size, tall: size.height * Self.upper, up: false)
        bottom.path = Self.row(size, tall: size.height * Self.lower, up: true)
        for teeth in [top, bottom] {
            teeth.fillColor = .init(gray: 1, alpha: 1)
            teeth.lineWidth = Self.edge * 0.8
            inside.addSublayer(teeth)
        }
        for line in [rim, top, bottom] { line.strokeColor = UIColor(red: 0.102, green: 0.102, blue: 0.102, alpha: 1).cgColor }
        for part in [hole, rim, top, bottom] { part.actions = ["transform": NSNull()] }
        for part in [hole, inside, rim] { layer.addSublayer(part) }
        show(open: 1, clench: 0)
    }

    private static func row(_ size: CGSize, tall: Double, up: Bool) -> CGPath {
        let teeth = CGMutablePath(), wide = size.width / Double(across)
        for i in 0..<across {
            let long = tall * (i == 0 || i == across - 1 ? 0.82 : 1)
            teeth.addRoundedRect(in: CGRect(x: Double(i) * wide, y: up ? size.height - long : -size.height, width: wide, height: size.height + long), cornerWidth: wide * 0.32, cornerHeight: wide * 0.32)
        }
        return teeth
    }

    func show(open: Double, clench: Double) {
        let gap = tall * (1 - Self.upper - Self.lower) + 1
        layer.setAffineTransform(CGAffineTransform(rotationAngle: turn).scaledBy(x: 1, y: open))
        top.setAffineTransform(CGAffineTransform(translationX: 0, y: gap * 0.5 * clench))
        bottom.setAffineTransform(CGAffineTransform(translationX: 0, y: -gap * 0.5 * clench))
    }
}
