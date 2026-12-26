import SwiftUI

@MainActor
final class Crumbs {
    private struct Lying { let layer: CALayer; var x, y, vx, vy, turn: Double; let slip: Double, number: Int }
    private struct Flying { let layer: CALayer; var x, y, vx, vy, life: Double; let lands: Bool }
    private struct Drop { let layer: CALayer; let from, to: CGPoint; let bow, time: Double; var age: Double }
    private static let most = 54, room = 141.0, stays = 3, thins = 0.7
    private var shown = 1.0, laid = 0
    private static let dry = [UIColor(red: 0.85, green: 0.63, blue: 0.36, alpha: 1), UIColor(red: 0.79, green: 0.55, blue: 0.27, alpha: 1), UIColor(red: 0.9, green: 0.74, blue: 0.49, alpha: 1), UIColor(red: 0.73, green: 0.48, blue: 0.24, alpha: 1)].map(speck)

    private static func speck(_ color: UIColor) -> CGImage? {
        UIGraphicsImageRenderer(size: CGSize(width: 24, height: 20)).image { page in
            let crumb = CGRect(x: 2, y: 2, width: 20, height: 15.2)
            color.setFill()
            page.cgContext.fillEllipse(in: crumb)
            UIColor(white: 0.1, alpha: 1).setStroke()
            page.cgContext.setLineWidth(2.4)
            page.cgContext.strokeEllipse(in: crumb)
        }.cgImage
    }

    private static func drop(_ color: UIColor) -> CGImage? {
        UIGraphicsImageRenderer(size: CGSize(width: 24, height: 20)).image { page in
            let pen = page.cgContext
            color.withAlphaComponent(0.85).setFill()
            pen.fillEllipse(in: CGRect(x: 3, y: 1, width: 18, height: 18))
            UIColor.white.withAlphaComponent(0.75).setFill()
            pen.fillEllipse(in: CGRect(x: 7, y: 4, width: 5, height: 5))
        }.cgImage
    }

    private var pictures = Crumbs.dry
    let plate = StillLayer(), air = StillLayer()
    private let middle: CGPoint
    private var lying: [Lying] = [], flying: [Flying] = [], drops: [Drop] = []
    var busy: Bool { !flying.isEmpty || !drops.isEmpty }

    init(middle: CGPoint) { self.middle = middle }

    private func crumb(_ r: Double, on layer: CALayer, _ x: Double, _ y: Double) -> CALayer {
        let crumb = StillLayer()
        crumb.contents = pictures.randomElement()!
        crumb.bounds.size = CGSize(width: r * 2.4, height: r * 2)
        crumb.position = CGPoint(x: x, y: y)
        layer.addSublayer(crumb)
        return crumb
    }

    func pour(_ sauce: UInt32) {
        pictures = [Self.drop(UIColor(Color(hex: sauce)))]
        for one in lying { one.layer.contents = pictures[0] }
    }

    func sweep() {
        for layer in lying.map(\.layer) + flying.map(\.layer) + drops.map(\.layer) { layer.removeFromSuperlayer() }
        (lying, flying, drops) = ([], [], [])
    }

    private func lie(_ x: Double, _ y: Double, _ r: Double) {
        let turn = Double.random(in: 0..<3)
        if lying.count >= Self.most { lying.removeFirst().layer.removeFromSuperlayer() }
        let one = crumb(r, on: plate, x, y)
        one.setAffineTransform(CGAffineTransform(rotationAngle: turn))
        lying.append(Lying(layer: one, x: x, y: y, vx: 0, vy: 0, turn: turn, slip: .random(in: 0.7...1.3), number: laid))
        if laid % Self.stays != 0 { one.opacity = Float(shown) }
        laid += 1
    }

    func drop(from spot: CGPoint, _ count: Int = 1) {
        for _ in 0..<count {
            let x = spot.x + .random(in: -12...12), y = spot.y + .random(in: -4...8)
            flying.append(Flying(layer: crumb(.random(in: 2...4.6), on: air, x, y), x: x, y: y, vx: .random(in: -26...26), vy: .random(in: -30...20), life: .random(in: 0.45...0.9), lands: true))
        }
    }

    func burst(from spot: CGPoint, _ count: Int, power: Double = 1, lands: Bool = true) {
        for i in 0..<count {
            let a = Double.random(in: 0..<6.3), v = Double.random(in: 60...260) * power
            flying.append(Flying(layer: crumb(.random(in: 2...6), on: air, spot.x, spot.y), x: spot.x, y: spot.y, vx: cos(a) * v, vy: sin(a) * v - 90 * power, life: .random(in: 0.5...0.95), lands: lands && i % 2 == 0))
        }
    }

    func gild(from spot: CGPoint) {
        let usual = pictures
        pictures = [Self.speck(UIColor(red: 0.96, green: 0.77, blue: 0.27, alpha: 1))]
        burst(from: spot, 34, power: 1.6, lands: false)
        pictures = usual
    }

    func pourBack(from: CGPoint, into glass: CGRect, _ count: Int) {
        for i in 0..<count {
            let one = crumb(.random(in: 3...7.5), on: air, from.x, from.y)
            one.isHidden = true
            drops.append(Drop(layer: one, from: from, to: CGPoint(x: .random(in: glass.minX...glass.maxX), y: .random(in: glass.minY...glass.maxY)), bow: .random(in: 14...34), time: .random(in: 0.24...0.34), age: -Double(i) * 0.014))
        }
    }

    func tick(_ dt: Double, tilt: Double, eating: Bool) {
        let goal = eating ? 1.0 : 0
        if shown != goal {
            shown = goal > shown ? min(goal, shown + dt / Self.thins) : max(goal, shown - dt / Self.thins)
            for one in lying where one.number % Self.stays != 0 { one.layer.opacity = Float(shown) }
        }
        slide(dt, push: tilt * 1500)
        drops = drops.compactMap { crumb in
            var crumb = crumb
            crumb.age += dt
            let t = max(0, crumb.age / crumb.time)
            guard t < 1 else { crumb.layer.removeFromSuperlayer(); return nil }
            crumb.layer.isHidden = t == 0
            let spot = CGPoint(x: crumb.from.x + (crumb.to.x - crumb.from.x) * t, y: crumb.from.y + (crumb.to.y - crumb.from.y) * t * t - sin(t * .pi) * crumb.bow)
            crumb.layer.position = GivenBack.inside(spot, reach: GivenBack.reach(of: crumb.layer.bounds.size), landing: crumb.to, middle: middle)
            #if DEBUG
            ThrowTally.shared.saw(crumb.layer.position, size: crumb.layer.bounds.size, landing: crumb.to, middle: middle)
            #endif
            return crumb
        }
        flying = flying.compactMap { crumb in
            var crumb = crumb
            crumb.life -= dt
            crumb.vx += tilt * 700 * dt
            crumb.vy += 620 * dt
            crumb.x += crumb.vx * dt
            crumb.y += crumb.vy * dt
            crumb.layer.position = CGPoint(x: crumb.x, y: crumb.y)
            if crumb.life > 0 { return crumb }
            crumb.layer.removeFromSuperlayer()
            if crumb.lands, hypot(crumb.x - middle.x, crumb.y - middle.y) < Self.room { lie(crumb.x, crumb.y, min(crumb.layer.bounds.height / 2, 4.2)) }
            return nil
        }
    }

    private func slide(_ dt: Double, push: Double) {
        for i in lying.indices where abs(push) > 95 || hypot(lying[i].vx, lying[i].vy) > 4 {
            var crumb = lying[i]
            let drag = exp(-3.2 * dt)
            crumb.vx = (crumb.vx + push * crumb.slip * dt) * drag
            crumb.vy = (crumb.vy + abs(push) * 0.35 * dt) * drag
            crumb.x += crumb.vx * dt
            crumb.y += crumb.vy * dt
            crumb.turn += crumb.vx * dt * 0.05
            let dx = crumb.x - middle.x, dy = crumb.y - middle.y, far = hypot(dx, dy)
            if far > Self.room {
                let nx = dx / far, ny = dy / far, out = crumb.vx * nx + crumb.vy * ny
                crumb.x = middle.x + nx * Self.room
                crumb.y = middle.y + ny * Self.room
                if out > 0 { crumb.vx -= out * nx * 1.25; crumb.vy -= out * ny * 1.25 }
            }
            crumb.layer.position = CGPoint(x: crumb.x, y: crumb.y)
            crumb.layer.setAffineTransform(CGAffineTransform(rotationAngle: crumb.turn))
            lying[i] = crumb
        }
    }
}
