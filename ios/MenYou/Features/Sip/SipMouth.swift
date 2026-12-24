import SwiftUI

struct SipMouth: View {
    let done: Bool
    var sipping = false
    private static let box = CGSize(width: 64, height: 64)
    private static let lips = VectorPath("M5 25C8 15 20 6 27 9Q32 11.5 37 9C44 6 56 15 59 25C54 39 43 45 32 45C21 45 10 39 5 25Z", in: box), smile = VectorPath("M10 25C18 21 25 24 32 24C39 24 46 21 54 25", in: box)
    private static let straw = VectorPath("M27.5 24H36.5V60Q32 63 27.5 60Z", in: box), stripes = VectorPath("M29 38L35 34V39L29 43ZM29 50L35 46V51L29 55Z", in: box)

    var body: some View {
        GeometryReader { space in
            let u = space.size.width / 64, ink = done ? Color.tomato : .ink, light = done ? Color.white : .paper
            ZStack {
                Self.lips.fill(ink)
                Self.smile.stroke(light, style: StrokeStyle(lineWidth: 2.6 * u, lineCap: .round))
                Self.straw.fill(light)
                Self.straw.stroke(ink, style: StrokeStyle(lineWidth: 3 * u, lineJoin: .round))
                Self.stripes.fill(ink)
            }
        }
        .aspectRatio(1, contentMode: .fit)
        .keyframeAnimator(initialValue: 1.0, trigger: sipping) { mouth, wide in mouth.scaleEffect(x: wide, y: 2 - wide) } keyframes: { _ in
            for wide in sipping ? [0.82, 1, 0.82, 1, 0.82, 1] : [1] { CubicKeyframe(wide, duration: 0.12) }
        }
        .animation(.spring(duration: 0.18, bounce: 0.4), value: done)
    }
}
