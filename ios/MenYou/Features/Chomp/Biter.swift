import SwiftUI

final class Biter: UIView {
    enum Mood: Equatable { case ready, held(Double), devouring, away, full, idle }
    static let size = CGSize(width: 78, height: 74)
    private static let rest = Head.Pose(x: 39, y: 45, r: 7, s: 0.88), waits = 1.4, nap = 3.2, bite = 0.3, bites = 3.0, smacks = 0.3, rests = 0.5, grows = 0.45, sips = 0.26
    let head = Head(who: "", at: Biter.rest)
    private let straw = Tube(wide: 6.6), leftovers = StillLayer(), drop = CAShapeLayer()
    private var clock = 0.0, drinks = false, face: [UIImage?] = [], grin: Grin?
    private(set) var mood = Mood.ready

    override init(frame: CGRect) {
        super.init(frame: frame)
        isUserInteractionEnabled = false
        head.drinks = true
        straw.layer.opacity = 1
        straw.layer.zPosition = 2
        drop.path = VectorPath("M5 0C5 4 9 6 9 10C9 15 1 15 1 10C1 6 5 4 5 0Z", in: CGSize(width: 10, height: 14)).path(in: CGRect(x: 0, y: 0, width: 10, height: 15)).cgPath
        drop.fillColor = UIColor(Color(hex: 0x9CCBEB)).cgColor
        drop.position = CGPoint(x: 38, y: 46)
        Self.crumble(on: leftovers)
        (drop.strokeColor, drop.lineWidth) = (UIColor(Color.pen).cgColor, 1.2)
        for part in [straw.layer, leftovers, drop] { head.layer.addSublayer(part) }
        layer.addSublayer(head.layer)
        dress()
    }

    required init?(coder: NSCoder) { fatalError() }

    private static func crumble(on plate: CALayer) {
        for (x, y, r, color) in [(17.0, 43.0, 2.6, 0xC98B4A), (22, 49, 1.9, 0xE9B872), (43, 48, 2.8, 0xC98B4A), (47, 42, 1.8, 0xE9B872), (36, 53, 2.1, 0xB5713A), (28, 54, 1.6, 0xE9B872)] as [(Double, Double, Double, UInt32)] {
            let crumb = CAShapeLayer()
            crumb.path = CGPath(roundedRect: CGRect(x: x - r, y: y - r, width: r * 2, height: r * 1.8), cornerWidth: r * 0.6, cornerHeight: r * 0.6, transform: nil)
            (crumb.fillColor, crumb.strokeColor, crumb.lineWidth) = (UIColor(Color(hex: color)).cgColor, UIColor(Color.pen).cgColor, 0.9)
            plate.addSublayer(crumb)
        }
    }

    func wear(_ face: Face, _ grin: Grin?, drinks: Bool) {
        guard self.face != [face.closed, face.open] || self.grin != grin || self.drinks != drinks else { return }
        (self.face, self.grin, self.drinks) = ([face.closed, face.open], grin, drinks)
        head.wear(face)
        head.bare(drinks ? nil : grin)
        straw.color.strokeColor = UIColor(face.hat.color).cgColor
        let lips = CGPoint(x: Head.size.width / 2, y: Head.size.height * 0.74)
        straw.draw(Straws.path(from: lips, to: CGPoint(x: lips.x + 21, y: lips.y + 20), bent: 1.4))
        dress()
    }

    func feel(_ new: Mood) {
        guard new != mood else { return }
        let old = mood
        mood = new
        if case .held = old, case .held(let much) = new { return lean(much) }
        if old == .away, new != .away { head.jump(to: Head.Pose(x: Self.rest.x, y: Self.rest.y, r: 0, s: 0.4)) }
        dress()
    }

    private func dress() {
        head.layer.isHidden = mood == .away
        let done = mood == .full
        straw.layer.isHidden = !drinks || done || mood == .idle
        leftovers.isHidden = drinks || !done
        drop.isHidden = !drinks || !done
        head.shake = mood == .devouring ? 3 : 0
        clock = 0
        switch mood {
        case .ready: head.go(to: Self.rest); drinks ? head.mouth(0) : head.mouth(Self.rests)
        case .held(let much): lean(much)
        case .devouring: lean(1)
        case .full, .idle:
            head.go(to: Head.Pose(x: Self.rest.x, y: Self.rest.y, r: 0, s: Self.rest.s))
            done ? head.stuff() : head.mouth(0)
        case .away: break
        }
    }

    private func lean(_ much: Double) {
        head.go(to: Head.Pose(x: Self.rest.x, y: Self.rest.y - 6 * much, r: Self.rest.r + 7 * much, s: Self.rest.s * (1 + Self.grows * much)))
        if !drinks { head.mouth(Self.rests + (1.5 - Self.rests) * much) }
    }

    func tick(_ dt: Double, isCalm: Bool, still: Bool) {
        guard mood != .away else { return }
        clock += dt
        switch mood {
        case .ready where still || !isCalm:
            clock = 0
            drinks ? head.suck(false) : head.mouth(Self.rests)
        case .ready: drinks ? sip(every: Self.nap, pulls: 2, each: Self.sips) : gnaw()
        case .held, .devouring: if drinks, !still { sip(every: 0, pulls: 1, each: 0.17) }
        default: break
        }
        head.tick(dt, still: still)
    }

    private func gnaw() {
        let t = (clock - Self.waits).truncatingRemainder(dividingBy: Self.nap + Self.bite * Self.bites + Self.smacks), chewed = t / Self.bite
        if t < 0 || t > Self.bite * Self.bites + Self.smacks { return head.mouth(Self.rests) }
        if chewed > Self.bites { return head.mouth(0) }
        let shut = 0.5 - 0.5 * cos(chewed * 2 * .pi)
        head.mouth(0.8 - 0.65 * shut, clench: shut)
        if chewed.truncatingRemainder(dividingBy: 1) < 0.1 { head.kick(r: 8) }
    }

    private func sip(every nap: Double, pulls: Int, each: Double) {
        let wait = nap > 0 ? Self.waits : 0, t = (clock - wait).truncatingRemainder(dividingBy: nap + each * 2 * Double(pulls))
        let on = t >= 0 && t < each * 2 * Double(pulls) && Int(t / each) % 2 == 0
        head.suck(on)
        straw.layer.setAffineTransform(CGAffineTransform(translationX: 0, y: on ? -1.5 : 0))
    }
}

struct BiterView: UIViewRepresentable {
    let face: Face, grin: Grin?, drinks: Bool, mood: Biter.Mood, box: StageBox

    func makeUIView(context: Context) -> Biter {
        let biter = Biter(frame: CGRect(origin: .zero, size: Biter.size))
        box.biter = biter
        return biter
    }

    func updateUIView(_ biter: Biter, context: Context) {
        box.biter = biter
        biter.wear(face, grin, drinks: drinks)
        biter.feel(mood)
    }
}
