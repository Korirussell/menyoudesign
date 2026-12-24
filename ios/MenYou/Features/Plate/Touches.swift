import UIKit

extension PlateStage {
    private static let holds = 0.52

    func listen() {
        let twice = UITapGestureRecognizer(target: self, action: #selector(tappedTwice)), once = UITapGestureRecognizer(target: self, action: #selector(tappedPlate))
        twice.numberOfTapsRequired = 2
        once.require(toFail: twice)
        for touch in [twice, once, held(#selector(heldPlate))] { addGestureRecognizer(touch) }
        for touch in [UITapGestureRecognizer(target: self, action: #selector(tappedHead)), held(#selector(heldHead))] { cast.addGestureRecognizer(touch) }
    }

    private func held(_ action: Selector) -> UIGestureRecognizer {
        let hold = UILongPressGestureRecognizer(target: self, action: action)
        hold.minimumPressDuration = Self.holds
        return hold
    }

    @objc private func tappedPlate() { shined ? bringFoodBack() : hearStory() }
    @objc private func tappedTwice() { app.chomp(dish, size: dish.fare.quick) }
    @objc private func heldPlate(_ hold: UIGestureRecognizer) { if hold.state == .began { app.readWords(of: dish) } }
    @objc private func tappedHead(_ tap: UIGestureRecognizer) { if let head = head(at: tap.location(in: cast)) { poke(head.who) } }

    @objc private func heldHead(_ hold: UIGestureRecognizer) {
        guard hold.state == .began else { return }
        head(at: hold.location(in: cast))?.who == me ? app.openMine(dish) : app.readWords(of: dish)
    }

    func poke(_ who: String) {
        if who == dish.who { return stop() }
        guard phase == .look else { return }
        if mine, isStillEating(who) { return app.swat(who, off: dish) }
        let own = dish.reviews.filter { $0.who == who }, topics = own.isEmpty ? Array(dish.reviews.filter { $0.thread.contains { $0.who == who } }.prefix(1)) : own
        if !topics.isEmpty {
            app.note("played", dish: dish.id, detail: topics[0].kind.rawValue)
            return play(topics)
        }
        if isTalking { return }
        heads[who]?.kick(r: 160, s: 9)
        app.speaker.effect { Gibberish.poke(GibberishVoice(of: who)) }
        app.say(who == me ? "You \(dish.fare.bitten) this one" : "\(app.name(of: who)) \(dish.fare.bitten), no words yet")
    }

    func label(of who: String) -> String {
        let name = app.name(of: who)
        if mine, isStillEating(who) { return "Swat \(name) off your plate" }
        let spoke = dish.reviews.contains { $0.thread.contains { $0.who == who } }
        if who == me { return spoke ? "Hear yourself" : "You \(dish.fare.bitten) this" }
        return spoke ? "Hear \(name)" : "\(name) \(dish.fare.bitten)"
    }
}

final class Guest: UIAccessibilityElement {
    let who: String
    private weak var stage: PlateStage?

    init(who: String, stage: PlateStage) {
        self.who = who
        self.stage = stage
        super.init(accessibilityContainer: stage.cast)
        accessibilityTraits = .button
    }

    override var accessibilityLabel: String? { get { stage?.label(of: who) } set {} }
    override var accessibilityFrame: CGRect { get { stage?.frameOnScreen(of: who) ?? .zero } set {} }
    override var accessibilityCustomActions: [UIAccessibilityCustomAction]? {
        get {
            guard let stage, who == stage.me else { return nil }
            return [UIAccessibilityCustomAction(name: "Your review") { [weak stage] _ in
                if let stage { stage.app.openMine(stage.dish) }
                return true
            }]
        }
        set {}
    }

    override func accessibilityActivate() -> Bool {
        stage?.poke(who)
        return true
    }
}
