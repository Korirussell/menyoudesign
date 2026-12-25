import SwiftUI

@MainActor
final class Straws {
    private struct Straw { let above = Tube(), under = Tube(); var rim = CGPoint.zero, side = 1.0, dipped = 0.0, seen = 0.0, isIn = false }
    private static let dips = 9.0, fades = 0.4
    nonisolated private static let above = 7.0, curve = 9.0
    let layer = StillLayer()
    private var straws: [String: Straw] = [:]

    func dip(_ who: String, into rim: CGPoint, side: Double, color: CGColor) {
        var straw = straws[who] ?? Straw()
        if straws[who] == nil {
            straw.under.layer.opacity = Float(Self.under)
            for tube in [straw.under, straw.above] { layer.addSublayer(tube.layer) }
        }
        for tube in [straw.under, straw.above] { tube.color.strokeColor = color }
        (straw.rim, straw.side, straw.isIn) = (rim, side, true)
        straws[who] = straw
    }

    func lift(_ who: String) { straws[who]?.isIn = false }

    func tick(_ dt: Double, _ heads: [String: Head], still: Bool) {
        for (who, var straw) in straws where straw.isIn || straw.seen > 0 {
            guard let head = heads[who] else {
                for tube in [straw.under, straw.above] { tube.layer.removeFromSuperlayer() }
                straws[who] = nil
                continue
            }
            let goal = straw.isIn ? 1.0 : 0
            straw.dipped = still ? 1 : straw.dipped + (goal - straw.dipped) * min(1, dt * Self.dips)
            straw.seen = straw.isIn ? min(1, straw.seen + dt / 0.15) : max(0, straw.seen - dt / Self.fades)
            if still, !straw.isIn {
                for tube in [straw.under, straw.above] { tube.layer.opacity = min(tube.layer.opacity, Float(straw.seen)) }
                straws[who] = straw
                continue
            }
            let lips = head.lips, loose = CGPoint(x: lips.x - straw.side * 34, y: lips.y + 8), t = straw.dipped
            let end = CGPoint(x: loose.x + (straw.rim.x - loose.x) * t, y: loose.y + (straw.rim.y - loose.y) * t)
            straw.above.draw(Self.path(from: lips, to: end, bent: t))
            straw.under.draw(Self.sunk(from: end, side: straw.side))
            straw.above.layer.opacity = Float(straw.seen)
            straw.under.layer.opacity = Float(max(0, t * 5 - 4) * Self.under * straw.seen)
            straws[who] = straw
        }
    }

    nonisolated static func path(from lips: CGPoint, to rim: CGPoint, bent: Double = 1) -> CGPath {
        let knee = CGPoint(x: rim.x + (lips.x - rim.x) * 0.14, y: min(lips.y, rim.y - above * bent)), path = CGMutablePath()
        path.move(to: rim)
        path.addArc(tangent1End: knee, tangent2End: lips, radius: min(curve, widest(from: rim, knee, to: lips)))
        path.addLine(to: lips)
        return path
    }

    nonisolated private static func widest(from a: CGPoint, _ knee: CGPoint, to b: CGPoint) -> Double {
        let one = CGPoint(x: a.x - knee.x, y: a.y - knee.y), two = CGPoint(x: b.x - knee.x, y: b.y - knee.y), long = hypot(one.x, one.y), other = hypot(two.x, two.y)
        let fold = long * other + one.x * two.x + one.y * two.y
        return fold > 0.001 ? min(long, other) * abs(one.x * two.y - one.y * two.x) / fold : 0
    }

    nonisolated static func sunk(from rim: CGPoint, side: Double) -> CGPath {
        let path = CGMutablePath()
        path.move(to: rim)
        path.addLine(to: CGPoint(x: rim.x - side * 9, y: rim.y + 48))
        return path
    }

    nonisolated static func draw(_ path: CGPath, _ color: CGColor, _ pen: CGContext, alpha: Double = 1) {
        pen.saveGState()
        pen.setAlpha(alpha)
        pen.beginTransparencyLayer(auxiliaryInfo: nil)
        pen.setLineCap(.butt)
        pen.setLineJoin(.round)
        for (ink, wide) in [(UIColor(Color.pen).cgColor, Tube.wide), (color, Tube.wide - 2.6)] {
            pen.setStrokeColor(ink)
            pen.setLineWidth(wide)
            pen.addPath(path)
            pen.strokePath()
        }
        pen.endTransparencyLayer()
        pen.restoreGState()
    }

    nonisolated static let under = 0.4
}

final class Tube {
    static let wide = 8.0
    let layer = StillLayer(), color = CAShapeLayer()
    private let edge = CAShapeLayer()

    init(wide: Double = wide) {
        edge.strokeColor = UIColor(Color.pen).cgColor
        edge.lineWidth = wide
        color.lineWidth = wide - 2.6
        for line in [edge, color] {
            line.fillColor = nil
            line.lineJoin = .round
            line.actions = ["path": NSNull(), "strokeColor": NSNull()]
            layer.addSublayer(line)
        }
        layer.opacity = 0
    }

    func draw(_ path: CGPath) {
        edge.path = path
        color.path = path
    }
}
