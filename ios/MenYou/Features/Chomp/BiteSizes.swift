import SwiftUI

struct ChompButton: View {
    @Environment(AppState.self) private var app
    let dish: Dish

    private var chomped: Bool { dish.bites.contains(app.feed?.me ?? "") }

    var body: some View {
        HStack(spacing: 8) {
            Image("icon-chomp").resizable().frame(width: 20, height: 20)
            Text(chomped ? "Chomped" : "Chomp").font(.inter(16, .medium))
        }
        .foregroundStyle(chomped ? Color.faint : .white)
        .frame(maxWidth: .infinity, minHeight: 50)
        .background(chomped ? .white : Color.ink, in: .capsule)
        .overlay { Capsule().strokeBorder(chomped ? Color.edge : .clear, lineWidth: 1.2) }
        .contentShape(.capsule)
        .onTapGesture { app.chomp(dish) }
        .onLongPressGesture(minimumDuration: 0.4) { app.pickBite(dish) }
        .sensoryFeedback(.impact(weight: .medium), trigger: app.sizing == dish.id)
        .accessibilityElement(children: .combine)
        .accessibilityAddTraits(.isButton)
        .accessibilityHint(chomped ? "" : "Hold to pick a bite size")
        .accessibilityAction { app.chomp(dish) }
    }
}

struct BiteSizes: View {
    @Environment(AppState.self) private var app
    let dish: Dish

    var body: some View {
        HStack(spacing: 8) {
            ForEach(BiteSize.allCases, id: \.self) { size in
                Button { app.chomp(dish, size: size) } label: {
                    VStack(spacing: 4) {
                        Image("icon-chomp").resizable().frame(width: 24 * size.scale, height: 24 * size.scale).frame(height: 36)
                        Text(size.name).font(.inter(12.5, .medium))
                    }
                    .frame(maxWidth: .infinity).frame(height: 70).background(.white, in: .rect(cornerRadius: 14)).contentShape(.rect)
                    .overlay { RoundedRectangle(cornerRadius: 14).strokeBorder(Color.ink, lineWidth: 1.2) }
                }
                .accessibilityLabel(size.name)
            }
        }
        .transition(.scale(scale: 0.7, anchor: .bottomLeading).combined(with: .opacity))
    }
}

extension AppState {
    func pickBite(_ dish: Dish) {
        guard let me = feed?.me, !dish.bites.contains(me) else { return chomp(dish) }
        withAnimation(.spring(duration: 0.3, bounce: 0.3)) { sizing = sizing == dish.id ? nil : dish.id }
    }
}
