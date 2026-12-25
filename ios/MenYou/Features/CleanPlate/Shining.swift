import SwiftUI

extension PlateStage {
    nonisolated static let polishGrown = 300 / 256 / 3.6
    private static let fades = 0.45, glints = 0.9
    private static var polished: [String: CGImage] = [:]

    static func finished(for dish: Dish, app: AppState, gold: Bool) -> CGImage? {
        let sauce = dish.isDrink ? app.pantry.outlines[dish.photo]?.sauce ?? FoodOutline.gravy : nil, look = "\(gold)\(sauce ?? 0)"
        if polished[look] == nil { polished[look] = polish(sauce.map { Color(hex: $0) }, gold: gold) }
        return polished[look]
    }

    private static func polish(_ dregs: Color?, gold: Bool) -> CGImage? {
        let maker = ImageRenderer(content: CleanPlate(dregs: dregs, gold: gold).compositingGroup().shadow(color: Color(hex: 0x280F00).opacity(0.22), radius: 5.5, y: 11).padding(44))
        maker.scale = 3.6
        return maker.cgImage
    }

    func shine() {
        guard phase == .look, !shined, !foodIsBack, !isTalking, eating.isEmpty, app.feed?.isClean(dish) == true, let picture = Self.finished(for: dish, app: app, gold: app.feed?.gold?.dish == dish.id && hasTurnedGold) else { return }
        shined = true
        clean.contents = picture
        clean.bounds.size = CGSize(width: Double(picture.width) * Self.polishGrown, height: Double(picture.height) * Self.polishGrown)
        clean.position = Self.middle
        show(clean: true)
        if !UIAccessibility.isReduceMotionEnabled { glint() }
        for who in heads.keys where who != dish.who && !flying.contains(who) { settle(who) }
        celebrate()
    }

    func bringFoodBack(staying: Bool = true) {
        guard shined else { return }
        shined = false
        if app.card?.dish == dish.id { app.putCardAway() }
        foodIsBack = staying
        show(clean: false)
        for who in dish.bites {
            food.eat(who, isStillEating(who))
            settle(who)
        }
        if staying { food.kick(1.2) }
    }

    private func show(clean on: Bool) {
        for (layer, seen) in [(clean, on), (food.layer, !on), (garnish, !on), (crumbs.plate, !on)] {
            let fade = CABasicAnimation(keyPath: "opacity")
            fade.fromValue = layer.presentation()?.opacity ?? layer.opacity
            fade.duration = Self.fades
            layer.opacity = seen ? 1 : 0
            layer.add(fade, forKey: "fade")
        }
    }

    private func glint() {
        let round = StillLayer(), streak = CAGradientLayer(), sweep = CABasicAnimation(keyPath: "position.x")
        round.bounds.size = CGSize(width: 296, height: 296)
        round.position = CGPoint(x: clean.bounds.midX, y: clean.bounds.midY)
        round.cornerRadius = 148
        round.masksToBounds = true
        streak.colors = [UIColor.white.withAlphaComponent(0).cgColor, UIColor.white.cgColor, UIColor.white.withAlphaComponent(0).cgColor]
        (streak.startPoint, streak.endPoint) = (CGPoint(x: 0, y: 0.5), CGPoint(x: 1, y: 0.5))
        streak.bounds.size = CGSize(width: 70, height: 420)
        streak.position = CGPoint(x: -120, y: 148)
        streak.setAffineTransform(CGAffineTransform(rotationAngle: 28 * .pi / 180))
        round.addSublayer(streak)
        clean.addSublayer(round)
        sweep.fromValue = -120
        sweep.toValue = 416
        sweep.duration = Self.glints
        sweep.beginTime = CACurrentMediaTime() + Self.fades
        CATransaction.begin()
        CATransaction.setCompletionBlock { round.removeFromSuperlayer() }
        streak.add(sweep, forKey: "sweep")
        CATransaction.commit()
    }
}
