import SwiftUI

struct PullCord: View {
    @AppStorage(Lights.key) private var on = true
    @Environment(\.accessibilityReduceMotion) private var still
    @GestureState private var drag: CGSize?
    @State private var ended = false
    @State private var pulled = 0.0
    @State private var swing = 0.0
    private static let above = 120.0, hang = 8.0, furthest = 22.0, enough = 9.0, tap = 4.0

    var body: some View {
        Color.clear.frame(width: 44, height: 50)
            .overlay(alignment: .top) { cord.offset(y: -Self.above) }
            .contentShape(.rect)
            .gesture(DragGesture(minimumDistance: 0).updating($drag) { move, drag, _ in drag = move.translation }.onEnded { letGo($0.translation) })
            .onChange(of: drag) { _, now in
                if let now { stretch(now.height) } else if !ended { settle() }
                ended = false
            }
            .sensoryFeedback(.impact(weight: .light), trigger: on)
            .accessibilityElement()
            .accessibilityLabel("Lights")
            .accessibilityValue(on ? "on" : "off")
            .accessibilityAddTraits(.isButton)
            .accessibilityAction { flip() }
    }

    private var cord: some View {
        VStack(spacing: -1) {
            Color.ink.frame(width: 1.4, height: Self.above + Self.hang + pulled)
            Bulb(lit: on).frame(width: 26, height: 32)
        }
        .fixedSize()
        .rotationEffect(.degrees(swing), anchor: .top)
    }

    private func stretch(_ down: Double) {
        guard !still else { return }
        pulled = Self.furthest * (1 - exp(-max(0, down) / 24))
    }

    private func letGo(_ move: CGSize) {
        ended = true
        if hypot(move.width, move.height) < Self.tap { return tug() }
        move.height > Self.enough ? release() : settle()
    }

    private func tug() {
        guard !still else { return flip() }
        withAnimation(.easeOut(duration: 0.11)) { pulled = Self.furthest * 0.7 } completion: { release() }
    }

    private func release() {
        flip()
        guard !still else { return }
        swing = 1.6
        settle()
    }

    private func settle() {
        withAnimation(.spring(duration: 0.45, bounce: 0.55)) { pulled = 0 }
        withAnimation(.spring(duration: 0.7, bounce: 0.75)) { swing = 0 }
    }

    private func flip() { Lights.turn { on.toggle() } }
}

private struct Bulb: View {
    let lit: Bool
    private static let box = CGSize(width: 26, height: 32)
    private static let glass = VectorPath("M9.9 8.4C9.8 11.4 5.4 13 5.4 18.4C5.4 22.8 8.8 25.8 13.1 25.8C17.4 25.8 20.6 22.7 20.6 18.3C20.6 13 16.3 11.4 16.1 8.4Z", in: box)
    private static let cap = VectorPath("M9.6 2.4Q13 0.8 16.4 2.4L16.2 8.2Q13 9.4 9.8 8.2Z", in: box)
    private static let wire = VectorPath("M10.4 18.6L11.8 16L13 18.8L14.3 16L15.7 18.6", in: box)
    private static let rays = VectorPath("M2.6 22.4L0.8 23.6M5.6 27L4.4 29M13 28.8V31.2M20.4 27L21.6 29M23.4 22.4L25.2 23.6", in: box)

    var body: some View {
        let line = StrokeStyle(lineWidth: 1.4, lineCap: .round, lineJoin: .round)
        ZStack {
            Self.glass.fill(lit ? Color.mango : .paper)
            Self.wire.stroke(Color.ink, style: StrokeStyle(lineWidth: 1, lineCap: .round, lineJoin: .round))
            Self.glass.stroke(Color.ink, style: line)
            Self.cap.fill(Color.ink)
            if lit { Self.rays.stroke(Color.ink, style: line) }
        }
    }
}
