import SwiftUI

struct PullCord: UIViewRepresentable {
    static let size = CGSize(width: 140, height: 190), past = 32.0
    @Environment(AppState.self) private var app
    @AppStorage(Lights.key) private var on = true

    func makeUIView(context: Context) -> BeadChain {
        let chain = BeadChain()
        chain.app = app
        app.room.hang(chain)
        return chain
    }

    func updateUIView(_ chain: BeadChain, context: Context) {
        chain.lit = on
        chain.flip = { Lights.turn { on.toggle() } }
    }
}

final class BeadChain: UIView {
    private struct Bead { var x, y, oldX, oldY: Double }
    private static let count = 15, gap = 7.0, gravity = 2300.0, anchor = CGPoint(x: 70, y: 0), pull = 13.0, give = 24.0, settles = 14, tap = 5.0, knob = CGSize(width: 48, height: 52)
    private static let rest = Double(count - 1) * gap, slack = 1.25, edge = Double(PullCord.size.width) - PullCord.past, bulbWide = 11.0, longestStep = 1.0 / 40, tugMs = 110.0
    private static let thump = UIImpactFeedbackGenerator(style: .light)
    weak var app: AppState?
    var lit = true {
        didSet {
            accessibilityValue = lit ? "on" : "off"
            ink()
        }
    }
    var flip: () -> Void = {}
    private var beads = (0..<count).map { Bead(x: anchor.x, y: Double($0) * gap, oldX: anchor.x, oldY: Double($0) * gap) }
    private var held: CGPoint?, start: CGPoint?, pulled = 0.0
    private let string = CAShapeLayer(), balls = CAShapeLayer(), bulb = CAShapeLayer(), rim = CAShapeLayer()
    private var end: CGPoint { CGPoint(x: beads[Self.count - 1].x, y: beads[Self.count - 1].y) }
    private var knobBox: CGRect { CGRect(x: end.x - 24, y: end.y - 16, width: Self.knob.width, height: Self.knob.height) }
    private var still: Bool { UIAccessibility.isReduceMotionEnabled }

    init() {
        super.init(frame: CGRect(origin: .zero, size: PullCord.size))
        string.fillColor = nil
        string.lineWidth = 1
        for part in [bulb, rim] { part.lineWidth = 1.5 }
        rim.fillColor = nil
        bulb.path = Self.glass
        rim.path = Self.waist
        bulb.addSublayer(rim)
        for part in [string, balls, bulb] { layer.addSublayer(part) }
        ink()
        draw()
        registerForTraitChanges([UITraitUserInterfaceStyle.self]) { (chain: BeadChain, _) in chain.ink() }
        addGestureRecognizer(Grab(target: self, action: #selector(grabbed)))
        isAccessibilityElement = true
        accessibilityTraits = .button
        accessibilityLabel = "Lights"
        nudge(5)
    }

    required init?(coder: NSCoder) { fatalError() }

    private static let glass = {
        let shape = UIBezierPath()
        shape.move(to: CGPoint(x: -3.5, y: -2))
        shape.addCurve(to: CGPoint(x: -9, y: 15), controlPoint1: CGPoint(x: -4, y: 4), controlPoint2: CGPoint(x: -9, y: 8))
        shape.addCurve(to: CGPoint(x: 9, y: 15), controlPoint1: CGPoint(x: -9, y: 23), controlPoint2: CGPoint(x: 9, y: 23))
        shape.addCurve(to: CGPoint(x: 3.5, y: -2), controlPoint1: CGPoint(x: 9, y: 8), controlPoint2: CGPoint(x: 4, y: 4))
        shape.close()
        return shape.cgPath
    }()

    private static let waist = {
        let line = UIBezierPath()
        line.move(to: CGPoint(x: -8.4, y: 12.5))
        line.addQuadCurve(to: CGPoint(x: 8.4, y: 12.5), controlPoint: CGPoint(x: 0, y: 15.5))
        return line.cgPath
    }()

    private func ink() {
        let ink = UIColor(Color.ink).resolvedColor(with: traitCollection).cgColor
        string.strokeColor = ink
        balls.fillColor = ink
        bulb.fillColor = UIColor(lit ? Color.mango : .paper).resolvedColor(with: traitCollection).cgColor
        for part in [bulb, rim] { part.strokeColor = lit ? UIColor(Color.pen).cgColor : ink }
    }

    override func point(inside point: CGPoint, with event: UIEvent?) -> Bool { knobBox.contains(point) }
    override var accessibilityFrame: CGRect { get { UIAccessibility.convertToScreenCoordinates(knobBox, in: self) } set {} }
    override func accessibilityActivate() -> Bool { tug(); return true }

    @objc private func grabbed(_ grab: UIGestureRecognizer) {
        let at = grab.location(in: self)
        switch grab.state {
        case .began:
            start = at
            held = end
        case .changed:
            guard !still else { return }
            let dx = at.x - Self.anchor.x, dy = max(20, at.y - 8), far = hypot(dx, dy), reach = min(far, Self.rest + Self.give * (1 - exp(-max(0, far - Self.rest) / 30)))
            held = CGPoint(x: Self.anchor.x + dx / far * reach, y: dy / far * reach)
            pulled = reach - Self.rest
        case .ended:
            let tapped = start.map { hypot(at.x - $0.x, at.y - $0.y) < Self.tap } ?? false
            held = nil
            if tapped { tug() } else if pulled > Self.pull { toggle() }
            pulled = 0
        default:
            held = nil
            pulled = 0
        }
    }

    private func tug() {
        guard !still else { return toggle() }
        held = CGPoint(x: end.x, y: end.y + Self.give)
        Task {
            try? await Task.sleep(for: .milliseconds(Self.tugMs))
            held = nil
            toggle()
        }
    }

    private func toggle() {
        Self.thump.impactOccurred()
        flip()
        nudge(3.2)
    }

    private func nudge(_ by: Double) {
        guard !still else { return }
        for i in beads.indices { beads[i].oldX -= by * Double(i) / Double(Self.count) }
    }

    func tick(_ dt: Double, push: Double) {
        let h = min(dt, Self.longestStep), gx = push * Self.gravity * h * h, gy = (1 - push * push).squareRoot() * Self.gravity * h * h, last = Self.count - 1, before = end
        for i in beads.indices {
            let vx = (beads[i].x - beads[i].oldX) * 0.988, vy = (beads[i].y - beads[i].oldY) * 0.988
            (beads[i].oldX, beads[i].oldY) = (beads[i].x, beads[i].y)
            beads[i].x += vx + gx
            beads[i].y += vy + gy
        }
        for _ in 0..<Self.settles {
            (beads[0].x, beads[0].y) = (Self.anchor.x, Self.anchor.y)
            if let held { (beads[last].x, beads[last].y) = (held.x, held.y) }
            for i in 1...last {
                let dx = beads[i].x - beads[i - 1].x, dy = beads[i].y - beads[i - 1].y, far = max(0.001, hypot(dx, dy)), long = Self.gap * (held == nil ? 1 : Self.slack)
                if held != nil, far <= long { continue }
                let off = (far - long) / far * 0.5, share = i > 1 ? 1.0 : 2
                if i > 1 {
                    beads[i - 1].x += dx * off
                    beads[i - 1].y += dy * off
                }
                beads[i].x -= dx * off * share
                beads[i].y -= dy * off * share
                beads[i].x = min(beads[i].x, Self.edge - (i == last ? Self.bulbWide : 3))
            }
        }
        if hypot(end.x - before.x, end.y - before.y) > 0.01 { draw() }
    }

    private func draw() {
        let line = CGMutablePath(), dots = CGMutablePath(), up = beads[Self.count - 3], end = end
        line.addLines(between: beads.map { CGPoint(x: $0.x, y: $0.y) })
        for bead in beads.dropLast() { dots.addEllipse(in: CGRect(x: bead.x - 2.1, y: bead.y - 2.1, width: 4.2, height: 4.2)) }
        string.path = line
        balls.path = dots
        bulb.position = end
        bulb.setAffineTransform(CGAffineTransform(rotationAngle: atan2(end.y - up.y, end.x - up.x) - .pi / 2))
    }
}

private final class Grab: UILongPressGestureRecognizer {
    override init(target: Any?, action: Selector?) {
        super.init(target: target, action: action)
        minimumPressDuration = 0
        allowableMovement = .greatestFiniteMagnitude
    }
}
