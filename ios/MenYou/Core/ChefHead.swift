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

    var body: some View {
        ZStack(alignment: .topLeading) {
            features
            HatView(color: face.hat.color)
                .frame(width: size * 0.66, height: size * 0.594)
                .rotationEffect(.degrees(-8))
                .offset(x: size * 0.17, y: -size * 0.3)
        }
        .frame(width: size, height: size - 1, alignment: .topLeading)
        .animation(.linear(duration: 0.08)) { $0.rotationEffect(.degrees(open ? (mouth?.side ?? 1) * loud * 13 : 0), anchor: UnitPoint(x: 0.5, y: 0.9)) }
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
                Self.puff.stroke(Color.pen, style: pen)
                Self.folds.stroke(Color.pen, lineWidth: space.size.width / 40)
                Self.band.fill(.white)
                Self.band.stroke(Color.pen, style: pen)
            }
        }
        .aspectRatio(40 / 36, contentMode: .fit)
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
