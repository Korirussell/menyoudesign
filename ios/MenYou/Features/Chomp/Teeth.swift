import SwiftUI

struct Teeth: View {
    let shut: Bool
    var biting = false
    private static let box = CGSize(width: 64, height: 64)
    nonisolated private static let upperLip = VectorPath("M6 33C4 14 18 7 25 10Q32 14 39 10C46 7 60 14 58 33Z", in: box)
    nonisolated private static let lowerLip = VectorPath("M6 31C6 50 18 58 32 58S58 50 58 31Z".replacing("S58 50 58 31", with: "C46 58 58 50 58 31"), in: box)

    var body: some View {
        jaws(0).keyframeAnimator(initialValue: 0.0, trigger: biting) { _, gap in jaws(gap) } keyframes: { _ in
            for gap in biting ? [7.0, 0, 7, 0] : [0] { CubicKeyframe(gap, duration: 0.15) }
        }
    }

    nonisolated private func jaws(_ gap: Double) -> some View {
        GeometryReader { space in
            let u = space.size.width / 64
            ZStack(alignment: .topLeading) {
                Self.upperLip.fill(shut ? Color.tomato : .ink).overlay(alignment: .topLeading) { Row(up: false, u: u).fill(shut ? .white : Color.paper).offset(y: 20 * u) }.offset(y: (shut ? 1 - gap : -5 - gap) * u)
                Self.lowerLip.fill(shut ? Color.tomato : .ink).overlay(alignment: .topLeading) { Row(up: true, u: u).fill(shut ? .white : Color.paper).offset(y: 32.5 * u) }.offset(y: (shut ? -1 + gap : 5 + gap) * u)
            }
        }
        .aspectRatio(1, contentMode: .fit)
        .animation(.spring(duration: 0.18, bounce: 0.4), value: shut)
    }

    private struct Row: Shape {
        let up: Bool
        let u: Double

        func path(in rect: CGRect) -> Path {
            Path { path in
                for i in 0..<4 {
                    let tall = i == 0 || i == 3 ? 9.5 : 12.5
                    path.addRoundedRect(in: CGRect(x: (14.7 + Double(i) * 9) * u, y: (up ? 12.5 - tall : 0) * u, width: 7.6 * u, height: tall * u), cornerSize: CGSize(width: 3 * u, height: 3 * u))
                }
            }
        }
    }
}
