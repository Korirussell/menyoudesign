import SwiftUI

extension PlateStage {
    private static let slam = UIImpactFeedbackGenerator(style: .heavy), reared = 2.9, slammed = 2.5
    private static var shouts: [String: CGImage] = [:]

    func isDevouring(_ who: String) -> Bool { app.feed?.devourLeft != nil && dish.bite(by: who) == .devour }

    func devour(_ who: String, _ head: Head, quickly: Bool = false) async {
        let visit = visit
        let low = Self.middle.y + 18
        head.stack(30)
        head.mouth(1)
        head.go(to: Head.Pose(x: Self.middle.x, y: low - 74, r: -8, s: Self.reared))
        try? await pause(quickly ? 260 : 400)
        head.go(to: Head.Pose(x: Self.middle.x, y: low, r: 5, s: Self.slammed))
        try? await pause(110)
        guard visit == self.visit else { return }
        head.mouth(0)
        food.eat(who, true)
        cloth.eat(who)
        food.kick(4)
        app.speaker.effect(Effects.thud)
        app.speaker.effect { Gibberish.crunch() }
        if who == me { Self.slam.impactOccurred() }
        shout("devour")
        if !still {
            crumbs.burst(from: Self.middle, 40, power: 1.5)
            quake()
        }
        for _ in 0..<(quickly ? 1 : 2) {
            try? await pause(170)
            head.mouth(0.6)
            try? await pause(110)
            head.mouth(0)
            cloth.bite(who)
        }
    }

    func shout(_ word: String, color: Color = .tomato, edge: Color = .white) {
        if Self.shouts[word] == nil {
            let text = Text(word).font(Font(Archivo.giant(64))).tracking(-2.6)
            let maker = ImageRenderer(content: ZStack {
                ForEach(0..<12) { i in text.foregroundStyle(edge).offset(x: cos(Double(i) * .pi / 6) * 5, y: sin(Double(i) * .pi / 6) * 5) }
                text.foregroundStyle(color)
            }.padding(14))
            maker.scale = 3
            Self.shouts[word] = maker.cgImage
        }
        guard let picture = Self.shouts[word] else { return }
        let sign = StillLayer(), show = CAKeyframeAnimation(keyPath: "opacity"), pop = CAKeyframeAnimation(keyPath: "transform.scale")
        sign.contents = picture
        sign.bounds.size = CGSize(width: Double(picture.width) / 3, height: Double(picture.height) / 3)
        sign.position = CGPoint(x: Self.middle.x, y: Self.middle.y + 128)
        sign.zPosition = 40
        sign.opacity = 0
        sign.setAffineTransform(CGAffineTransform(rotationAngle: -6 * .pi / 180))
        people.addSublayer(sign)
        show.values = [0, 1, 1, 0]
        show.keyTimes = [0, 0.1, 0.75, 1]
        show.duration = 1.1
        pop.values = [0.4, 1.18, 1, 1]
        pop.keyTimes = [0, 0.14, 0.26, 1]
        pop.duration = 1.1
        CATransaction.begin()
        CATransaction.setCompletionBlock { sign.removeFromSuperlayer() }
        sign.add(show, forKey: "show")
        if !still { sign.add(pop, forKey: "pop") }
        CATransaction.commit()
    }

    private func quake() {
        let shake = CAKeyframeAnimation(keyPath: "position")
        shake.values = [(0, 0), (-9, 6), (8, -5), (-6, -4), (4, 3), (0, 0)].map { CGPoint(x: $0.0, y: $0.1) }
        shake.duration = 0.28
        shake.isAdditive = true
        for part in [world, people] { part.add(shake, forKey: "quake") }
    }
}
