import SwiftUI

struct Face {
    var closed, open: UIImage?
    var hat = Hat.classic
    static func drawn(hat: Hat) -> Face { Face(closed: UIImage(resource: .chefClosed), open: UIImage(resource: .chefOpen), hat: hat) }
}

struct ChefHead: View {
    let face: Face
    let size: CGFloat
    var mouth: Mouth?
    var wide = false

    private static let lips = 0.72
    private var open: Bool { mouth?.open ?? wide }
    private var loud: Double { mouth?.loud ?? (wide ? 1 : 0) }
    private var reaction: Reaction? { mouth?.reaction }

    var body: some View {
        ZStack(alignment: .topLeading) {
            features.brightness(reaction == .smoke ? -0.35 : 0).saturation(reaction == .smoke ? 0.5 : 1)
            HatView(color: face.hat.color)
                .frame(width: size * 0.72, height: size * 0.648)
                .modifier(HatPop(popping: reaction == .hat))
                .offset(x: size * 0.14, y: -size * 0.34)
            if let reaction { ReactionView(reaction: reaction, size: size) }
        }
        .frame(width: size, height: size - 1, alignment: .topLeading)
        .rotationEffect(.degrees(open ? (mouth?.side ?? 1) * loud * 13 : 0), anchor: UnitPoint(x: 0.5, y: 0.9))
        .animation(.linear(duration: 0.08), value: mouth?.side)
        .modifier(Hop(count: mouth?.hops ?? 0))
        .modifier(Shake(on: mouth?.shouting ?? false))
        .accessibilityHidden(true)
    }

    @ViewBuilder private var features: some View {
        let height = size - 1
        if open {
            ZStack {
                picture(face.open).mask(alignment: .top) { Rectangle().frame(height: height * Self.lips) }
                picture(face.open).mask(alignment: .bottom) { Rectangle().frame(height: height * (1 - Self.lips)) }
                    .scaleEffect(y: 0.75 + loud * 0.65, anchor: UnitPoint(x: 0.5, y: Self.lips))
            }
        } else {
            picture(face.closed)
        }
    }

    private func picture(_ image: UIImage?) -> some View {
        Image(uiImage: image ?? UIImage()).resizable().frame(width: size, height: size - 1)
    }
}

struct HatView: View {
    let color: Color
    private static let box = CGSize(width: 40, height: 36)
    private static let puff = VectorPath("M8.5 25C2.5 24.5 1 15.5 6 12.2C4.6 5.6 12.4 2 17 5.6C19.2 0.8 27.6 0.6 28.6 5.8C33.6 3 40.4 8 36.4 14C40 18.6 36.6 25 31.5 25Z", in: box)
    private static let folds = VectorPath("M14.5 24C13.4 19 14.2 14 16.6 10.6M25.5 24C26.6 19 25.8 14 23.4 10.6", in: box)
    private static let band = VectorPath("M8.5 23.5H31.5L30.6 32.6Q20 35 9.4 32.6Z", in: box)

    var body: some View {
        GeometryReader { space in
            let pen = StrokeStyle(lineWidth: 1.5 * space.size.width / 40, lineCap: .round, lineJoin: .round)
            ZStack {
                Self.puff.fill(color)
                Self.puff.stroke(Color.ink, style: pen)
                Self.folds.stroke(Color.ink, lineWidth: space.size.width / 40)
                Self.band.fill(.white)
                Self.band.stroke(Color.ink, style: pen)
            }
        }
        .aspectRatio(40 / 36, contentMode: .fit)
    }
}

private struct HatPop: ViewModifier {
    let popping: Bool
    private struct Pose { var turn = -8.0, lift = 0.0 }

    func body(content: Content) -> some View {
        content.keyframeAnimator(initialValue: Pose(), trigger: popping) { hat, pose in
            GeometryReader { space in hat.rotationEffect(.degrees(pose.turn)).offset(y: -pose.lift * space.size.height) }
        } keyframes: { _ in
            KeyframeTrack(\.turn) {
                CubicKeyframe(popping ? 170 : -8, duration: 0.5)
                CubicKeyframe(popping ? 352 : -8, duration: 0.5)
                MoveKeyframe(-8)
            }
            KeyframeTrack(\.lift) {
                CubicKeyframe(popping ? 0.95 : 0, duration: 0.5)
                CubicKeyframe(0, duration: 0.5)
                CubicKeyframe(popping ? 0.14 : 0, duration: 0.18)
                CubicKeyframe(0, duration: 0.27)
            }
        }
    }
}

private struct Hop: ViewModifier {
    let count: Int

    func body(content: Content) -> some View {
        content.keyframeAnimator(initialValue: 0.0, trigger: count) { head, lift in
            head.visualEffect { view, space in view.offset(y: -lift * space.size.height) }
        } keyframes: { _ in
            LinearKeyframe(0.12, duration: 0.08)
            LinearKeyframe(0, duration: 0.08)
        }
    }
}

private struct Shake: ViewModifier {
    let on: Bool

    func body(content: Content) -> some View {
        TimelineView(.animation(paused: !on)) { clock in
            let swing = on ? sin(clock.date.timeIntervalSinceReferenceDate * 2 * .pi / 0.12) * 0.03 : 0
            content.visualEffect { view, space in view.offset(x: swing * space.size.width) }
        }
    }
}

private struct ReactionView: View {
    let reaction: Reaction
    let size: CGFloat
    private static let box = CGSize(width: 100, height: 60)
    private static let puffs = [("M22 34q-8-1-7-8 1-6 8-5 3-7 9-3 6 4 1 10 0 7-11 6z", -1.0), ("M78 34q8-1 7-8-1-6-8-5-3-7-9-3-6 4-1 10 0 7 11 6z", 1.0)].map { (VectorPath($0.0, in: box), $0.1) }
    private static let wisps = ["M34 50q-8-8 0-16t0-16", "M50 46q-8-8 0-16t0-16", "M66 50q-8-8 0-16t0-16"].map { VectorPath($0, in: box) }
    private static let hearts = [(20, 46), (50, 40), (80, 46)].map { VectorPath("M\($0.0) \($0.1)c-9-6-11-11-7-14 3-2 6 0 7 3 1-3 4-5 7-3 4 3 2 8-7 14z", in: box) }

    var body: some View {
        TimelineView(.animation) { clock in
            let now = clock.date.timeIntervalSinceReferenceDate
            switch reaction {
            case .hat: EmptyView()
            case .steam:
                ZStack {
                    ForEach(0..<4) { i in
                        let (puff, way) = Self.puffs[i % 2], step = phase(now, every: 0.55, late: i > 1 ? 0.27 : 0)
                        inked(puff, fill: .white, width: 1.8).offset(x: way * (step * 26 - 8) * size / 48, y: (2 - step * 18) * size / 48).opacity(step < 0.65 ? 1 : (1 - step) / 0.35)
                    }
                }
                .frame(width: size * 2.1, height: size * 1.26).offset(x: -size * 0.55)
            case .smoke:
                ZStack {
                    ForEach(0..<3) { i in rising(Self.wisps[i].stroke(Color(hex: 0x5A5A5A), style: StrokeStyle(lineWidth: 0.03 * size, lineCap: .round)), phase(now, every: 0.8, late: i == 1 ? 0.35 : 0)) }
                }
                .frame(width: size, height: size * 0.6).offset(y: -size * 0.62)
            case .kiss:
                ZStack {
                    ForEach(0..<3) { i in rising(inked(Self.hearts[i], fill: Color(hex: 0xE8837A), width: 1.5), phase(now, every: 0.9, late: Double(i) * 0.25)) }
                }
                .frame(width: size * 1.2, height: size * 0.72).offset(x: -size * 0.1, y: -size * 0.3)
            }
        }
        .allowsHitTesting(false)
    }

    private func phase(_ now: Double, every: Double, late: Double) -> Double { ((now - late) / every).truncatingRemainder(dividingBy: 1) }

    private func inked(_ shape: VectorPath, fill: Color, width: Double) -> some View {
        shape.fill(fill).overlay { shape.stroke(Color.ink, style: StrokeStyle(lineWidth: width * size / 48, lineCap: .round, lineJoin: .round)) }
    }

    private func rising(_ view: some View, _ step: Double) -> some View {
        view.offset(y: (10 - 24 * step) * size / 100).opacity(step < 0.4 ? step / 0.4 : (1 - step) / 0.6)
    }
}

struct PokeableHead: View {
    @Environment(AppState.self) private var app
    let who: String
    let size: CGFloat
    @State private var pokes = 0

    var body: some View {
        ChefHead(face: app.face(who), size: size)
            .modifier(Hop(count: pokes))
            .onTapGesture {
                pokes += 1
                app.speaker.playOver(Gibberish.poke(GibberishVoice(of: who)))
            }
            .sensoryFeedback(.impact(weight: .light), trigger: pokes)
    }
}
