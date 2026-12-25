import SwiftUI

struct SipGlass: View {
    var gone = 0.0
    var done = false
    var sipping = false
    private static let box = CGSize(width: 64, height: 64)
    private static let glass = VectorPath("M9 21H55L48.5 57Q48 60 45 60H19Q16 60 15.5 57Z", in: box), straw = VectorPath("M28 52L35.5 7.5L51 4", in: box)

    var body: some View {
        GeometryReader { space in
            let u = space.size.width / 64, ink = done ? Color.tomato : .ink, light = done ? Color.white : .paper, line = StrokeStyle(lineWidth: 5.5 * u, lineCap: .round, lineJoin: .round)
            ZStack {
                Self.glass.fill(light)
                Self.straw.stroke(ink, style: line)
                Drink(gone: gone).fill(ink)
                Self.glass.stroke(ink, style: line)
            }
        }
        .aspectRatio(1, contentMode: .fit)
        .keyframeAnimator(initialValue: 1.0, trigger: sipping) { glass, wide in glass.scaleEffect(x: wide, y: 2 - wide, anchor: .bottom) } keyframes: { _ in
            for wide in sipping ? [0.9, 1, 0.9, 1, 0.9, 1] : [1] { CubicKeyframe(wide, duration: 0.12) }
        }
        .animation(.spring(duration: 0.3, bounce: 0.3), value: gone)
        .animation(.spring(duration: 0.18, bounce: 0.4), value: done)
    }

    private struct Drink: Shape {
        var gone: Double
        var animatableData: Double { get { gone } set { gone = newValue } }
        private static let full = 29.0, floor = 58.0, wall = 6.5 / 36, rim = 21.0

        func path(in rect: CGRect) -> Path {
            let u = rect.width / 64, top = Self.full + (Self.floor - Self.full) * gone, lean = (top - Self.rim) * Self.wall, foot = (Self.floor - Self.rim) * Self.wall
            return Path { path in
                path.addLines([CGPoint(x: (9 + lean) * u, y: top * u), CGPoint(x: (55 - lean) * u, y: top * u), CGPoint(x: (55 - foot) * u, y: Self.floor * u), CGPoint(x: (9 + foot) * u, y: Self.floor * u)])
                path.closeSubpath()
            }
        }
    }
}

extension BiteSize {
    var drained: Double {
        switch self {
        case .nibble: 0.28
        case .chomp: 0.6
        case .devour: 0.95
        }
    }
}
