import SwiftUI

struct MiniHome: View {
    @Environment(AppState.self) private var app
    @Environment(\.accessibilityReduceMotion) private var still
    let step: Int
    let dish: Dish?
    private static let widget = 146.0, app = 38.0

    static var hasEditMenu: Bool { if #available(iOS 18, *) { true } else { false } }

    var body: some View {
        TimelineView(.animation(paused: still)) { clock in
            let now = clock.date.timeIntervalSinceReferenceDate
            ZStack(alignment: .topLeading) {
                Color.line
                apps(now)
                if step == 0 { Touch(now: now).offset(x: 58, y: 96) }
                if step == 1 { edit(now).transition(.opacity) }
                if step == 2 { widget.transition(.scale(scale: 0.6).combined(with: .opacity)).offset(x: 22, y: 33) }
            }
        }
        .frame(height: 212).clipShape(.rect(cornerRadius: 4)).dynamicTypeSize(.large)
        .accessibilityHidden(true)
    }

    private func apps(_ now: Double) -> some View {
        LazyVGrid(columns: Array(repeating: GridItem(.fixed(Self.app), spacing: 14), count: 3), spacing: 16) {
            ForEach(0..<9, id: \.self) { i in
                RoundedRectangle(cornerRadius: 10).fill(.paper).frame(height: Self.app)
                    .rotationEffect(.degrees(step == 2 || still ? 0 : sin(now * 22 + Double(i)) * 2.5))
            }
        }
        .frame(width: 142).offset(x: 190, y: 24)
    }

    private func edit(_ now: Double) -> some View {
        ZStack(alignment: .topLeading) {
            Text(Self.hasEditMenu ? "Edit" : "+").font(.inter(12, .medium)).padding(.horizontal, 12).padding(.vertical, 4).background(.paper, in: .capsule).offset(x: 18, y: 14)
            if Self.hasEditMenu {
                VStack(alignment: .leading, spacing: 0) {
                    ForEach(["Add Widget", "Customize", "Edit Pages"], id: \.self) { name in
                        Text(name).font(.inter(12, name == "Add Widget" ? .medium : .light)).padding(.horizontal, 12).frame(width: 132, height: 34, alignment: .leading)
                            .overlay(alignment: .bottom) { Color.line.frame(height: 1) }
                    }
                }
                .background(.paper, in: .rect(cornerRadius: 12)).shadow(color: .black.opacity(0.08), radius: 8, y: 6).offset(x: 18, y: 44)
            }
            Touch(now: now).offset(x: Self.hasEditMenu ? 104 : 14, y: Self.hasEditMenu ? 46 : 9)
        }
    }

    private var widget: some View {
        Group { if let dish { fresh(dish) } else { quiet } }
            .frame(width: Self.widget, height: Self.widget).background(Color.card).clipShape(.rect(cornerRadius: 22))
    }

    private var quiet: some View {
        VStack(spacing: 4) {
            Image(.chefClosed).resizable().scaledToFit().frame(height: 48)
            Text("Kitchen's quiet").font(.hand(20))
            Text("Friends' new dishes land here").font(.inter(10)).foregroundStyle(Color.quiet).multilineTextAlignment(.center)
        }
        .padding(10)
    }

    private func fresh(_ dish: Dish) -> some View {
        VStack(spacing: 0) {
            DishPicture(image: app.pantry.images[dish.photo], plate: dish.plateStyle, stickers: dish.stickers ?? [])
                .scaleEffect(Self.widget / DishPicture.size.width * 0.92).frame(width: Self.widget, height: Self.widget - 36).clipped()
            HStack(spacing: 6) {
                ChefHead(face: app.face(dish.who), size: 17)
                Text(app.name(of: dish.who)).font(.inter(11, .medium)).lineLimit(1).minimumScaleFactor(0.8)
                Spacer(minLength: 0)
            }
            .padding(.horizontal, 10).frame(height: 36).background(.paper)
        }
    }
}

private struct Touch: View {
    let now: Double

    var body: some View {
        Circle().fill(Color.ink.opacity(0.14)).strokeBorder(Color.ink, lineWidth: 1.4).frame(width: 34, height: 34)
            .scaleEffect(0.9 + 0.1 * sin(now * 4.2))
    }
}
