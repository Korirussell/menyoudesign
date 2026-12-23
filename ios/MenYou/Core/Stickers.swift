import SwiftUI

struct Sticker: Codable, Identifiable, Equatable {
    static let all = ["star", "heart", "sparkle", "steam", "egg", "toast", "moon", "zzz", "chili", "yum", "snow", "gift"]
    static let size = 50.0

    let id: String
    var x, y, turn: Double
}

struct StickerView: View {
    let sticker: Sticker

    var body: some View {
        if Sticker.all.contains(sticker.id) {
            Image("sticker-" + sticker.id).resizable()
                .shadow(color: .white, radius: 0.7).shadow(color: .white, radius: 0.7).shadow(color: .white, radius: 0.7).shadow(color: .black.opacity(0.18), radius: 2, y: 2)
                .frame(width: Sticker.size, height: Sticker.size)
                .rotationEffect(.degrees(sticker.turn))
                .position(x: sticker.x + Sticker.size / 2, y: sticker.y + Sticker.size / 2)
        }
    }
}
