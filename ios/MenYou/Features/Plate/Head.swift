import SwiftUI

@MainActor
final class Head {
    struct Pose: Equatable { var x = 0.0, y = 0.0, r = 0.0, s = 1.0 }
    nonisolated static let size = CGSize(width: 64, height: 62), hatTilt = -8 * Double.pi / 180
    nonisolated static let toLips = (0.72 - 0.5) * 62
    nonisolated private static let lips = 0.72
    private static let stiff = 210.0, damp = 19.0, longestStep = 1.0 / 40, jumps = 20.0
    nonisolated static let hatBox = CGRect(x: 10, y: -27, width: 46, height: 41.4)
    private static var hats: [Hat: CGImage] = [:]
    private static let pinches = NSCache<CGImage, CGImage>()

    let who: String
    let layer = StillLayer()
    private let shut = StillLayer(), upper = StillLayer(), jaw = StillLayer(), hat = StillLayer(), dots: CALayer
    private var closed, sucked, stuffed: CGImage?
    private var fangs: Fangs?, loud = 0.0
    var drinks = false
    private(set) var lips = CGPoint.zero
    private var cloud: CALayer?, reacting: Reaction?
    private(set) var now: Pose
    private(set) var goal: Pose
    private var speed = Pose(s: 0)
    var home: Pose
    static let homeLayer = 6.0
    var shake = 0.0
    let beat = Double.random(in: 0..<6)

    init(who: String, at pose: Pose) {
        self.who = who
        now = pose
        goal = pose
        home = pose
        dots = Self.badge()
        let size = Self.size
        layer.bounds.size = size
        shut.frame = CGRect(origin: .zero, size: size)
        upper.frame = CGRect(x: 0, y: 0, width: size.width, height: size.height * Self.lips)
        upper.contentsRect = CGRect(x: 0, y: 0, width: 1, height: Self.lips)
        jaw.anchorPoint = CGPoint(x: 0.5, y: 0)
        jaw.bounds.size = CGSize(width: size.width, height: size.height * (1 - Self.lips))
        jaw.position = CGPoint(x: size.width / 2, y: size.height * Self.lips)
        jaw.contentsRect = CGRect(x: 0, y: Self.lips, width: 1, height: 1 - Self.lips)
        hat.frame = Self.hatBox
        hat.setAffineTransform(CGAffineTransform(rotationAngle: Self.hatTilt))
        for part in [shut, upper, jaw, hat, dots] { layer.addSublayer(part) }
        upper.isHidden = true
        jaw.isHidden = true
        dots.isHidden = true
        draw()
    }

    func wear(_ face: Face) {
        closed = face.closed?.cgImage
        (sucked, stuffed) = (nil, nil)
        if drinks, let closed { pinch(closed) }
        shut.contents = closed
        upper.contents = face.open?.cgImage
        jaw.contents = face.open?.cgImage
        hat.contents = Self.hat(face.hat)
    }

    func bare(_ grin: Grin?) {
        fangs?.layer.removeFromSuperlayer()
        fangs = grin.map { Fangs($0, on: Self.size) }
        if let fangs { layer.insertSublayer(fangs.layer, below: hat) }
        mouth(loud)
    }

    static func hat(_ hat: Hat) -> CGImage? {
        if let made = hats[hat] { return made }
        let maker = ImageRenderer(content: HatView(color: hat.color).frame(width: hatBox.width, height: hatBox.height))
        maker.scale = 8
        hats[hat] = maker.cgImage
        return hats[hat]
    }

    func react(_ reaction: Reaction?) {
        guard reaction != reacting else { return }
        reacting = reaction
        cloud?.removeFromSuperlayer()
        cloud = reaction?.drawn()
        if let cloud { layer.addSublayer(cloud) }
        if reaction == .hat { popHat() }
    }

    private func popHat() {
        let turn = CAKeyframeAnimation(keyPath: "transform.rotation.z"), lift = CAKeyframeAnimation(keyPath: "transform.translation.y"), pop = CAAnimationGroup()
        turn.values = [Self.hatTilt, .pi * 0.95, Self.hatTilt + .pi * 2]
        lift.values = [0, -36, 0, -6, 0]
        lift.keyTimes = [0, 0.35, 0.7, 0.85, 1]
        turn.keyTimes = [0, 0.35, 0.7]
        for part in [turn, lift] { part.calculationMode = .cubic }
        pop.animations = [turn, lift]
        pop.duration = 1.4
        hat.add(pop, forKey: "pop")
    }

    var unheard = false { didSet { dots.isHidden = !unheard } }
    func lookIn(from side: Double) {
        dots.frame.origin.x = side > 0 ? -8 : Self.size.width - 17
        dots.setAffineTransform(CGAffineTransform(scaleX: side > 0 ? -1 : 1, y: 1))
    }
    func go(_ change: (inout Pose) -> Void) { change(&goal) }
    func go(to pose: Pose) { goal = pose }
    func jump(to pose: Pose) {
        (now, goal, speed) = (pose, pose, Pose(s: 0))
        draw()
    }
    func kick(r: Double = 0, s: Double = 0) { speed.r += r; speed.s += s }
    func stack(_ z: Double) { layer.zPosition = z }

    private func pinch(_ face: CGImage) {
        sucked = Self.pinches.object(forKey: face)
        guard sucked == nil else { return }
        Task {
            guard let made = await Task.detached(priority: .userInitiated, operation: { Self.pinched(face) }).value else { return }
            Self.pinches.setObject(made, forKey: face)
            if closed === face { sucked = made }
        }
    }

    nonisolated static func pinched(_ face: CGImage) -> CGImage? { squeezed(face, by: 0.3, around: lips, tall: 0.13) }

    nonisolated static let roomy = 1.4

    nonisolated private static func squeezed(_ face: CGImage, by much: Double, around middle: Double, tall band: Double) -> CGImage? {
        let size = CGSize(width: much < 0 ? size.width * roomy : size.width, height: size.height), full = Self.size.width
        let paper = UIGraphicsImageRendererFormat(), rows = 62, tall = size.height / Double(rows)
        paper.scale = 4
        return UIGraphicsImageRenderer(size: size, format: paper).image { page in
            for row in 0..<rows {
                let y = Double(row) * tall, off = (Double(row) / Double(rows) - middle) / band, w = full * (1 - much * exp(-off * off))
                page.cgContext.saveGState()
                page.cgContext.clip(to: CGRect(x: 0, y: y, width: size.width, height: tall))
                UIImage(cgImage: face).draw(in: CGRect(x: (size.width - w) / 2, y: 0, width: w, height: size.height))
                page.cgContext.restoreGState()
            }
        }.cgImage
    }

    func stuff() {
        mouth(0)
        if stuffed == nil, let closed { stuffed = Self.squeezed(closed, by: -0.3, around: 0.72, tall: 0.14) }
        shut.contents = stuffed
        shut.frame = CGRect(x: Self.size.width * (1 - Self.roomy) / 2, y: 0, width: Self.size.width * Self.roomy, height: Self.size.height)
    }

    func suck(_ on: Bool) {
        mouth(0)
        if on, let sucked { shut.contents = sucked }
    }

    func mouth(_ loud: Double, clench: Double = 0) {
        self.loud = loud
        if sucked != nil || stuffed != nil { shut.contents = closed }
        if stuffed != nil { shut.frame = CGRect(origin: .zero, size: Self.size) }
        let open = loud > 0.08
        shut.isHidden = open
        upper.isHidden = !open
        jaw.isHidden = !open
        fangs?.layer.isHidden = !open
        if open { fangs?.show(open: 0.75 + loud * 0.4, clench: clench) }
        if open { jaw.setAffineTransform(CGAffineTransform(scaleX: 1, y: 0.75 + loud * 0.65)) }
    }

    func tick(_ dt: Double, lean: Double = 0, sway: Double = 0, still: Bool = false) {
        if still {
            if drinks, hypot(goal.x - now.x, goal.y - now.y) > Self.jumps {
                let fade = CABasicAnimation(keyPath: "opacity")
                fade.fromValue = 0
                fade.duration = 0.35
                layer.add(fade, forKey: "fade")
            }
            now = goal
        } else {
            var left = dt
            while left > 0 {
                let h = min(left, Self.longestStep)
                spring(&now.x, goal.x, &speed.x, h)
                spring(&now.y, goal.y, &speed.y, h)
                spring(&now.r, goal.r, &speed.r, h)
                spring(&now.s, goal.s, &speed.s, h)
                left -= Self.longestStep
            }
        }
        draw(lean: lean, sway: sway, jitter: still ? 0 : .random(in: -0.5...0.5) * shake)
    }

    private func spring(_ at: inout Double, _ goal: Double, _ speed: inout Double, _ h: Double) {
        speed += ((goal - at) * Self.stiff - speed * Self.damp) * h
        at += speed * h
    }

    private func draw(lean: Double = 0, sway: Double = 0, jitter: Double = 0) {
        layer.position = CGPoint(x: now.x + sway + jitter, y: now.y + jitter)
        let size = max(0.001, now.s), turn = (now.r + lean) * .pi / 180, down = Self.toLips * size
        lips = CGPoint(x: layer.position.x - sin(turn) * down, y: layer.position.y + cos(turn) * down)
        layer.setAffineTransform(CGAffineTransform(rotationAngle: (now.r + lean) * .pi / 180).scaledBy(x: size, y: size))
    }

    private static let badgePicture = {
        let bubble = Text("•••").font(.system(size: 8, weight: .bold)).tracking(1).foregroundStyle(Color.pen).frame(width: 25, height: 17)
            .background(.white, in: .rect(cornerRadii: .init(topLeading: 9, bottomLeading: 2, bottomTrailing: 9, topTrailing: 9)))
            .overlay { UnevenRoundedRectangle(cornerRadii: .init(topLeading: 9, bottomLeading: 2, bottomTrailing: 9, topTrailing: 9)).strokeBorder(Color.pen, lineWidth: 1.3) }
        let maker = ImageRenderer(content: bubble)
        maker.scale = 4
        return maker.cgImage
    }()

    private static func badge() -> CALayer {
        let badge = StillLayer()
        badge.contents = badgePicture
        badge.frame = CGRect(x: size.width - 17, y: 12, width: 25, height: 17)
        return badge
    }
}
