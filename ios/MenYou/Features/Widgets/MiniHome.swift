import SwiftUI

struct MiniHome: View {
    @Environment(AppState.self) private var app
    @Environment(\.accessibilityReduceMotion) private var still
    let step: Int
    let dish: Dish?
    private static let widget = 158.0, app = 38.0, sky: UInt32 = 0xAFCFE8

    static var hasEditMenu: Bool { if #available(iOS 18, *) { true } else { false } }

    var body: some View {
        TimelineView(.animation(paused: still)) { clock in
            let now = clock.date.timeIntervalSinceReferenceDate
            ZStack(alignment: .topLeading) {
                Cloth(color: Self.sky)
                apps(now)
                if step == 0 { Touch(now: now).offset(x: 58, y: 96) }
                if step == 1 { edit(now).transition(.opacity) }
                if step == 2 { widget.transition(.scale(scale: 0.6).combined(with: .opacity)).offset(x: 20, y: 27) }
            }
        }
        .frame(height: 212).clipShape(.rect(cornerRadius: 28)).dynamicTypeSize(.large)
        .accessibilityHidden(true)
    }

    private func apps(_ now: Double) -> some View {
        LazyVGrid(columns: Array(repeating: GridItem(.fixed(Self.app), spacing: 14), count: 3), spacing: 16) {
            ForEach(0..<9, id: \.self) { i in
                RoundedRectangle(cornerRadius: 10).fill(.paper.opacity(0.7)).frame(height: Self.app)
                    .rotationEffect(.degrees(step == 2 || still ? 0 : sin(now * 22 + Double(i)) * 2.5))
            }
        }
        .frame(width: 142).offset(x: 194, y: 33)
    }

    private func edit(_ now: Double) -> some View {
        ZStack(alignment: .topLeading) {
            Text(Self.hasEditMenu ? "Edit" : "+").font(.archivo(13, 700)).padding(.horizontal, 13).padding(.vertical, 5).background(.paper, in: .capsule).offset(x: 18, y: 14)
            if Self.hasEditMenu {
                VStack(alignment: .leading, spacing: 0) {
                    ForEach(["Add Widget", "Customize", "Edit Pages"], id: \.self) { name in
                        Text(name).font(.archivo(13, name == "Add Widget" ? 800 : 500)).padding(.horizontal, 14).frame(width: 138, height: 36, alignment: .leading)
                    }
                }
                .background(.paper, in: .rect(cornerRadius: 18)).offset(x: 18, y: 48)
            }
            Touch(now: now).offset(x: Self.hasEditMenu ? 108 : 14, y: Self.hasEditMenu ? 49 : 9)
        }
    }

    private var widget: some View {
        Group {
            if let dish { WidgetFace(dish: dish, cook: app.name(of: dish.who), image: app.pantry.images[dish.photo], feed: app.feed) { if dish.isDrink { SipGlass() } else { Teeth(shut: false) } } } else { WidgetNote(title: "Kitchen's quiet", words: "Friends' new dishes land here") }
        }
        .frame(width: Self.widget, height: Self.widget).background { Cloth(color: dish.flatMap { app.feed?.cloth(of: $0.who) } ?? Cloth.plain) }.clipShape(.rect(cornerRadius: 26))
        .shadow(color: Color(hex: 0x280F00).opacity(0.2), radius: 5, y: 5)
    }
}

private struct Touch: View {
    let now: Double

    var body: some View {
        Circle().fill(Color.tomato.opacity(0.35)).strokeBorder(Color.tomato, lineWidth: 3).frame(width: 34, height: 34)
            .scaleEffect(0.9 + 0.1 * sin(now * 4.2))
    }
}
