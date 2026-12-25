import SwiftUI

struct DishPicture: View {
    static let size = CGSize(width: 358, height: 292)
    static let foodSize = 196.0
    let image: UIImage?
    let plate: PlateStyle
    var stickers: [Sticker] = []
    var clean = false
    var gold = false
    var dregs: Color?

    var body: some View {
        ZStack {
            if clean {
                CleanPlate(dregs: dregs, gold: gold)
            } else if plate != .photo {
                PlateView(style: plate)
                ServedFood(image: image, fills: false)
                    .frame(width: Self.foodSize, height: Self.foodSize)
                    .rotationEffect(.degrees(-6))
                    .shadow(color: .black.opacity(0.14), radius: 4, y: 6)
            } else {
                ServedFood(image: image, fills: true).clipShape(.rect(cornerRadius: 28))
            }
            ForEach(stickers) { StickerView(sticker: $0) }
        }
        .frame(width: Self.size.width, height: Self.size.height)
    }
}

struct ServedFood: View {
    let image: UIImage?
    let fills: Bool

    var body: some View {
        Color.clear.overlay { Image(uiImage: image ?? UIImage()).resizable().aspectRatio(contentMode: fills ? .fill : .fit) }.clipped()
    }
}
