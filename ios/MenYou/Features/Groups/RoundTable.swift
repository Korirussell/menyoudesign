import SwiftUI

struct RoundTable: View {
    struct Guest: Identifiable { let id: String, face: Face, isWaiting: Bool }
    let guests: [Guest]
    static let height = 322.0
    private static let ring = 116.0, head = 62.0, plate = 0.68

    var body: some View {
        ZStack {
            ServedPlate(picture: nil, plate: .porcelain).scaleEffect(Self.plate)
            ForEach(Array(guests.enumerated()), id: \.element.id) { i, guest in
                let turn = Double(i) / Double(guests.count) * 2 * .pi - .pi / 2
                ChefHead(face: guest.face, size: Self.head).opacity(guest.isWaiting ? 0.4 : 1)
                    .offset(x: cos(turn) * Self.ring, y: sin(turn) * Self.ring + 6).transition(.scale(scale: 0.1).combined(with: .opacity))
            }
        }
        .frame(minWidth: 0, maxWidth: .infinity).frame(height: Self.height)
        .animation(.spring(duration: 0.4, bounce: 0.35), value: guests.map(\.id))
        .accessibilityHidden(true)
    }
}
