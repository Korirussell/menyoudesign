import SwiftUI

struct TableSheet<Content: View>: View {
    var headroom = 0.0
    var lift = 0.0
    let close: () -> Void
    @ViewBuilder let content: Content
    @Environment(\.accessibilityReduceMotion) private var still
    @State private var height = 300.0
    @State private var up = false
    @GestureState private var pulled = 0.0
    private static var most: Double { 0.74 }
    private static var letsGo: Double { 90 }

    var body: some View {
        GeometryReader { space in
            let tallest = min((space.size.height + space.safeAreaInsets.top) * Self.most, space.size.height - lift - 24)
            ZStack(alignment: .bottom) {
                Color.black.opacity(up ? 0.18 : 0).ignoresSafeArea().contentShape(.rect).onTapGesture(perform: leave)
                    .accessibilityLabel("Close").accessibilityAddTraits(.isButton)
                if up {
                    ScrollView {
                        content.padding(.horizontal, 18).padding(.top, headroom > 0 ? 0 : 24).padding(.bottom, 18)
                            .onGeometryChange(for: Double.self) { $0.size.height } action: { height = $0 }
                    }
                    .scrollBounceBehavior(.basedOnSize).scrollClipDisabled(headroom > 0).scrollIndicators(.hidden).scrollDisabled(height <= tallest)
                    .frame(height: min(height, tallest))
                    .background(.paper, in: .rect(cornerRadius: 38))
                    .modifier(Rounded(on: headroom == 0))
                    .padding(8).padding(.bottom, lift)
                    .offset(y: max(0, pulled))
                    .simultaneousGesture(DragGesture(minimumDistance: 12).updating($pulled) { drag, pulled, _ in if height <= tallest { pulled = drag.translation.height } }
                        .onEnded { if height <= tallest, $0.translation.height > Self.letsGo || $0.predictedEndTranslation.height > Self.letsGo * 3 { leave() } })
                    .transition(still ? .opacity : .move(edge: .bottom).combined(with: .offset(y: headroom + 40)))
                    .accessibilityAddTraits(.isModal)
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottom)
            .animation(.interactiveSpring, value: pulled)
        }
        .ignoresSafeArea(.container, edges: .bottom)
        .dynamicTypeSize(.readable)
        .onAppear { withAnimation(.spring(duration: 0.38, bounce: 0.2)) { up = true } }
        .accessibilityAction(.escape, leave)
    }

    private func leave() {
        withAnimation(.easeIn(duration: 0.18)) { up = false } completion: { close() }
    }
}

private struct Rounded: ViewModifier {
    let on: Bool
    func body(content: Content) -> some View { if on { content.clipShape(.rect(cornerRadius: 38)) } else { content } }
}
