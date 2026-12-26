import SwiftUI

struct TalkRing: View {
    let done: Double
    let face: Face
    let mouth: Mouth?
    let shrink: Double
    static let size = 221.0
    private static let line = 13.0, gap = 0.006, plate = 180.0

    var body: some View {
        ZStack {
            Circle().fill(Color.paper).overlay(Circle().stroke(Color.ink, lineWidth: 1.6)).frame(width: Self.plate, height: Self.plate)
            arc(from: 0, to: 0.5).stroke(Color.ink.opacity(0.16), lineWidth: Self.line)
            arc(from: 0.5, to: 1).stroke(Color.tomato.opacity(0.28), lineWidth: Self.line)
            if done > Self.gap { arc(from: 0, to: min(0.5, done)).stroke(Color.ink, lineWidth: Self.line) }
            if done > 0.5 + Self.gap { arc(from: 0.5, to: min(1, done)).stroke(Color.tomato, lineWidth: Self.line) }
            ChefHead(face: face, size: 104, mouth: mouth).scaleEffect(shrink).offset(y: 10)
        }
        .frame(width: Self.size, height: Self.size)
        .accessibilityHidden(true)
    }

    private func arc(from: Double, to: Double) -> some Shape {
        Circle().inset(by: Self.line / 2).trim(from: from + Self.gap, to: max(from + Self.gap, to == 0.5 || to == 1 ? to - Self.gap : to)).rotation(.degrees(-90))
    }
}
