import SwiftUI

struct SourceTag: View {
    let source: FoodSource

    var body: some View {
        HStack(spacing: 5) {
            if source == .cooked { HatView(color: .white).frame(width: 15, height: 14) }
            Text(source.name).font(.inter(11.5, source == .cooked ? .medium : .regular))
        }
        .foregroundStyle(source == .cooked ? Color.ink : Color(hex: 0x555555))
        .padding(.horizontal, 9).frame(height: 24)
        .background(source == .cooked ? Color.mango : .white, in: .capsule)
        .overlay { Capsule().strokeBorder(source == .cooked ? Color.ink : Color(hex: 0xDADADA), lineWidth: 1.2) }
        .fixedSize()
    }
}
