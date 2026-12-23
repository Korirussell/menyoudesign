import SwiftUI

struct DishPicture: View {
    static let size = CGSize(width: 358, height: 292)
    static let foodSize = 196.0
    let image: UIImage?
    let plate: PlateStyle
    var stickers: [Sticker] = []
    var bites: [Bite] = []
    var clean = false
    var peeking: AnyView?
    var settled = false

    var body: some View {
        ZStack {
            Color.card
            if clean {
                Image("crayon-mango").resizable().frame(width: 260, height: 210).opacity(0.55).offset(y: 9)
                peeking
                CleanPlate(shining: settled)
            } else if plate != .photo {
                Image("crayon-mango").resizable().frame(width: 260, height: 210).opacity(0.55).offset(y: 9)
                if !plate.hidesTheCrowd { peeking }
                PlateView(style: plate)
                BittenFood(image: image, bites: bites, fills: false)
                    .frame(width: Self.foodSize, height: Self.foodSize)
                    .rotationEffect(.degrees(-6))
                    .shadow(color: .black.opacity(0.14), radius: 4, y: 6)
                if plate.hidesTheCrowd { peeking }
            } else {
                BittenFood(image: image, bites: bites, fills: true)
                peeking
            }
            ForEach(stickers) { StickerView(sticker: $0) }
        }
        .frame(width: Self.size.width, height: Self.size.height)
    }
}

extension Dish {
    func mark(_ slot: Int, size: BiteSize, on outline: FoodOutline) -> Bite {
        isCutout ? outline.bite(slot, size: DishPicture.foodSize, scale: size.scale) : .photo(slot, in: DishPicture.size, scale: size.scale)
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
