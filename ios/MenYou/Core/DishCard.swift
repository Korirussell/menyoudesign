import SwiftUI

struct DishPicture: View {
    static let size = CGSize(width: 358, height: 292)
    static let foodSize = 196.0
    let image: UIImage?
    let plate: PlateStyle
    var stickers: [Sticker] = []
    var bites: [Bite] = []
    var clean = false
    var gold = false
    var dregs: Color?

    var body: some View {
        ZStack {
            if clean {
                CleanPlate(dregs: dregs, gold: gold)
            } else if plate != .photo {
                PlateView(style: plate)
                BittenFood(image: image, bites: bites, fills: false)
                    .frame(width: Self.foodSize, height: Self.foodSize)
                    .rotationEffect(.degrees(-6))
                    .shadow(color: .black.opacity(0.14), radius: 4, y: 6)
            } else {
                BittenFood(image: image, bites: bites, fills: true).clipShape(.rect(cornerRadius: 28))
            }
            ForEach(stickers) { StickerView(sticker: $0) }
        }
        .frame(width: Self.size.width, height: Self.size.height)
    }
}

extension Dish {
    func marks(in feed: Feed?, on outline: FoodOutline) -> [Bite] {
        isDrink ? [] : bites.enumerated().map { bite($0, by: $1, in: feed, on: outline, page: isCutout ? CGSize(width: DishPicture.foodSize, height: DishPicture.foodSize) : DishPicture.size, scale: 1) }
    }
}

struct BittenFood: View {
    let image: UIImage?
    let bites: [Bite]
    let fills: Bool

    var body: some View {
        Canvas { page, size in
            guard let image else { return }
            let scale = (fills ? max : min)(size.width / image.size.width, size.height / image.size.height)
            let w = image.size.width * scale, h = image.size.height * scale
            page.drawLayer { layer in
                layer.draw(Image(uiImage: image), in: CGRect(x: (size.width - w) / 2, y: (size.height - h) / 2, width: w, height: h))
                let nibbles = bites.flatMap(\.nibbles).map { Path(ellipseIn: $0) }
                layer.blendMode = .sourceAtop
                for nibble in nibbles { layer.stroke(nibble, with: .color(fills ? .ink : .pen), lineWidth: 2.8) }
                layer.blendMode = .destinationOut
                for nibble in nibbles { layer.fill(nibble, with: .color(.black)) }
            }
        }
    }
}
