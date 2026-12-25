import SwiftUI

struct Sipping {
    static let most = 4, turnTakes = 2.2, headSize = 0.95, highest = 78.0, widest = 58.0, roomy = 62.0
    let head: Head.Pose
    let rim: CGPoint
    let side: Double

    static func turns(for people: Int) -> Int { max(1, (people + most - 1) / most) }

    init(seat: Int, turn: Int = 0, at brim: FoodOutline.Brim, food: CGSize) {
        let side = seat % 2 == 0 ? 1.0 : -1, outer = seat >= 2, middle = PlateStage.middle
        func x(_ at: Double) -> Double { middle.x + (at - 0.5) * food.width }
        let edge = x(side > 0 ? brim.right : brim.left), centre = x((brim.left + brim.right) / 2), y = middle.y + (brim.y - 0.5) * food.height
        let nearest = centre + side * min(Self.widest, abs(edge - centre)), above = max(Self.highest, y - 57)
        self.side = side
        head = Head.Pose(x: nearest + side * (outer ? 80 : 30), y: above + (outer ? 40 : 0), r: side * 6, s: Self.headSize)
        rim = CGPoint(x: centre + (edge - centre) * (outer ? 0.66 : 0.28) - side * Double(turn) * 5, y: y + 7)
    }
}

extension PlateStage {
    private static let pulls: [BiteSize: Int] = [.chomp: 2, .devour: 6], gentle = UIImpactFeedbackGenerator(style: .soft)

    static func sipping(_ slot: Int, of dish: Dish, app: AppState, turns: Int, seat: Int? = nil) -> Sipping {
        Sipping(seat: seat ?? slot / turns % Sipping.most, turn: slot % turns, at: (app.pantry.outlines[dish.photo] ?? .rough).brim, food: dish.isCutout ? Food.cutSize : Food.photoSize)
    }

    var turns: Int { Sipping.turns(for: dish.bites.count) }
    func isTheirTurn(_ who: String) -> Bool { !dish.isDrink || dish.bites.firstIndex(of: who).map { $0 % turns == turn } == true }
    func sipping(_ slot: Int) -> Sipping {
        let usual = Self.sipping(slot, of: dish, app: app, turns: turns)
        guard phase != .munch, dish.bites.indices.contains(slot) else { return usual }
        let others = heads.filter { $0.key != dish.bites[slot] }.values.map(\.goal)
        func elbowRoom(_ sip: Sipping) -> Double { min(Sipping.roomy, others.map { hypot($0.x - sip.head.x, $0.y - sip.head.y) }.min() ?? Sipping.roomy) }
        return (0..<Sipping.most).map { Self.sipping(slot, of: dish, app: app, turns: turns, seat: $0) }.reduce(usual) { elbowRoom($1) > elbowRoom($0) ? $1 : $0 }
    }

    func takeTurns(_ now: Double, still: Bool) {
        guard dish.isDrink, phase != .cough, !isTalking else { return }
        let next = still ? 0 : Int(now / Sipping.turnTakes) % turns
        guard next != turn else { return }
        turn = next
        for who in dish.bites where isStillEating(who) && !eating.contains(who) { settle(who) }
    }

    func dip(_ who: String) {
        guard let slot = dish.bites.firstIndex(of: who) else { return }
        let spot = sipping(slot)
        straws.dip(who, into: spot.rim, side: spot.side, color: UIColor(app.face(who).hat.color).cgColor)
    }

    func takeSip(by who: String, still: Bool) async {
        guard let head = heads[who], let slot = dish.bites.firstIndex(of: who) else { return }
        let spot = sipping(slot), pulls = Self.pulls[dish.bite(by: who)] ?? 2
        head.go(to: Head.Pose(x: spot.head.x + spot.side * 40, y: spot.head.y - 16, r: spot.side * 18, s: spot.head.s))
        try? await pause(230)
        dip(who)
        head.go(to: spot.head)
        try? await pause(190)
        cloth.eat(who)
        food.eat(who, true)
        app.speaker.effect { Effects.slurp(pulls: pulls) }
        for pull in 0..<pulls {
            head.suck(true)
            if who == me { Self.gentle.impactOccurred() }
            food.kick(0.5)
            if pull == 2, isDevouring(who) { shout("chug") }
            try? await pause(125)
            head.suck(false)
            cloth.bite(who)
            if !still { crumbs.drop(from: head.lips) }
            try? await pause(65)
        }
        straws.lift(who)
        if !still { crumbs.burst(from: head.lips, 4, power: 0.45) }
        try? await pause(120)
    }
}
