import UIKit

extension PlateStage {
    private static let holds = 0.52

    func listen() {
        let twice = UITapGestureRecognizer(target: self, action: #selector(tappedTwice)), once = UITapGestureRecognizer(target: self, action: #selector(tappedPlate))
        twice.numberOfTapsRequired = 2
        once.require(toFail: twice)
        for touch in [twice, once, held(#selector(heldPlate))] { addGestureRecognizer(touch) }
        let flick = UIPanGestureRecognizer(target: self, action: #selector(flickedHead))
        flick.maximumNumberOfTouches = 1
        flick.delegate = cast
        for touch in [UITapGestureRecognizer(target: self, action: #selector(tappedHead)), held(#selector(heldHead)), flick] { cast.addGestureRecognizer(touch) }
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

    @objc private func flickedHead(_ flick: UIPanGestureRecognizer) {
        guard flick.state == .began else { return }
        let moved = flick.translation(in: cast), at = flick.location(in: cast)
        if let head = head(at: CGPoint(x: at.x - moved.x, y: at.y - moved.y)) ?? head(at: at) { swat(head.who, toward: moved.x < 0 ? -1 : 1) }
    }

    func poke(_ who: String) {
        if who == dish.who { return stop() }
        guard phase == .look else { return }
        let own = dish.reviews.filter { $0.who == who }, topics = own.isEmpty ? Array(dish.reviews.filter { $0.thread.contains { $0.who == who } }.prefix(1)) : own
        if !topics.isEmpty {
            app.note("played", dish: dish.id, detail: topics[0].kind.rawValue)
            return play(topics)
        }
        if canSwat(who) { return swat(who) }
        if isTalking || flying.contains(who) || eating.contains(who) { return }
        heads[who]?.kick(r: 160, s: 9)
        app.speaker.effect { Gibberish.poke(GibberishVoice(of: who)) }
        app.say(who == me ? isAsleep(who) ? "You haven't had yours yet" : "You \(dish.fare.bitten) this one" : "\(app.name(of: who)) hasn't had any yet")
    }

    func label(of who: String) -> String {
        let name = app.name(of: who)
        if isAsleep(who) { return who == me ? "You haven't had yours yet" : "\(name) hasn't had any yet" }
        let spoke = dish.reviews.contains { $0.thread.contains { $0.who == who } }
        if who == me { return spoke ? "Hear yourself" : "You \(dish.fare.bitten) this" }
        return spoke ? "Hear \(name)" : "Swat \(name)"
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
            guard let stage, !stage.isAsleep(who) else { return nil }
            guard who == stage.me else {
                return [UIAccessibilityCustomAction(name: "Swat \(stage.app.name(of: who))") { [weak stage, who] _ in
                    stage?.swat(who)
                    return true
                }]
            }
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
