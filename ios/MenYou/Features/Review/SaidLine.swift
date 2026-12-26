import SwiftUI

struct SaidLine: View {
    @Environment(AppState.self) private var app
    @Environment(\.accessibilityReduceMotion) private var still
    let line: any Line
    let thing: Thing
    var reply: (() -> Void)?
    var changes = false
    private static let head = 38.0

    private var mine: Bool { line.who == app.feed?.me }
    private var ate: Bool { line.iAte == true }
    private var talking: Bool { app.playing?.words == thing.key || app.notes.isOn(thing.key) }
    private var isAloud: Bool { line.kind == .voice && line.recording != nil }

    var body: some View {
        HStack(alignment: .top, spacing: 10) {
            ChefHead(face: app.face(line.who), size: Self.head, mouth: talking ? app.mouth : nil).padding(.top, 16)
            VStack(alignment: .leading, spacing: 4) {
                HStack(spacing: 6) {
                    Text(app.name(of: line.who)).font(.archivo(14, 700))
                    if let at = line.at, let ago = Clock.ago(at) { Text(ago).font(.archivo(13)).foregroundStyle(Color.soft) }
                }
                words
                    .padding(.leading, 14).padding(.trailing, BittenBubble.bite + 6).padding(.vertical, 11)
                    .background(BittenBubble(eaten: ate ? 1 : 0).fill(Color.paper))
                    .animation(still ? nil : .spring(duration: 0.3, bounce: 0.45), value: ate)
                HStack(spacing: 18) {
                    if !isAloud { act(talking ? "Stop" : "Hear it") { app.hear(line, as: thing) }.accessibilityLabel(talking ? "Stop" : "Hear \(mine ? "yours" : app.name(of: line.who) + "'s \(thing.name)")") }
                    if let reply { act(changes ? "Change reply" : "Reply", reply).accessibilityIdentifier("reply \(line.who)") }
                    if case .story = thing {} else { MoreButton(thing: thing, size: 34) }
                }
            }
            Spacer(minLength: 0)
            if let eaten = line.eaten { EatWords(thing: thing, eaten: eaten, ate: ate, mine: mine).padding(.top, 20) }
        }
    }

    @ViewBuilder private var words: some View {
        if isAloud { SaidAloud(line: line, clip: thing.key) } else { Text(line.said).font(.archivo(16)).fixedSize(horizontal: false, vertical: true).accessibilityIdentifier("said \(thing.key)") }
    }

    private func act(_ name: String, _ tap: @escaping () -> Void) -> some View {
        Button(action: tap) { Text(name).font(.archivo(14, 700)).foregroundStyle(Color.soft).frame(minHeight: 34).contentShape(.rect) }.buttonStyle(.plain)
    }
}

private struct EatWords: View {
    @Environment(AppState.self) private var app
    let thing: Thing
    let eaten: Int
    let ate, mine: Bool

    var body: some View {
        Button { app.eat(thing, !ate) } label: {
            VStack(spacing: 2) {
                Heart(isEaten: ate, isOutlined: !ate, cut: ate ? .chomped : .none).frame(width: 20, height: 20)
                Text("\(eaten)").font(.archivo(12, 600)).monospacedDigit().foregroundStyle(ate ? Color.tomato : .soft).opacity(eaten == 0 ? 0 : 1)
            }
            .frame(width: 44, height: 44).contentShape(.rect)
        }
        .buttonStyle(.plain).disabled(mine).opacity(mine && eaten == 0 ? 0 : 1)
        .sensoryFeedback(.impact(weight: .light), trigger: ate) { _, now in now }
        .accessibilityHidden(mine && eaten == 0)
        .accessibilityLabel(mine ? "\(eaten) ate this" : "\(ate ? "Put back" : "Eat") \(app.name(of: thing.maker))'s \(thing.name)")
        .accessibilityValue(mine ? "" : "\(eaten) ate it")
        .accessibilityIdentifier("eat \(thing.key)")
    }
}
