import SwiftUI

struct BittenBubble: Shape {
    static let bite = 17.0
    private static let corner = 18.0, teeth = [(-150.0, 0.62), (165, 0.66), (120, 0.62)]
    var eaten: Double

    var animatableData: Double {
        get { eaten }
        set { eaten = newValue }
    }

    func path(in rect: CGRect) -> Path {
        let whole = Path(roundedRect: rect, cornerRadius: min(Self.corner, rect.height / 2))
        guard eaten > 0.01 else { return whole }
        let size = Self.bite * eaten, at = CGPoint(x: rect.maxX - 1, y: rect.minY + 1)
        func circle(_ middle: CGPoint, _ r: Double) -> Path { Path(ellipseIn: CGRect(x: middle.x - r, y: middle.y - r, width: r * 2, height: r * 2)) }
        return Self.teeth.reduce(whole.subtracting(circle(at, size * 0.8))) { left, tooth in
            let turn = tooth.0 * .pi / 180
            return left.subtracting(circle(CGPoint(x: at.x + cos(turn) * size * 0.5, y: at.y + sin(turn) * size * 0.5), size * tooth.1))
        }
    }
}
