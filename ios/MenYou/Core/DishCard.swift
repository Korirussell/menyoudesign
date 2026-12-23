import SwiftUI

struct DishPicture: View {
    static let size = CGSize(width: 358, height: 292)
    static let foodSize = 196.0
    let image: UIImage?
    let cutout: Bool
    var bites: [Bite] = []
    var peeking: AnyView?

    var body: some View {
        ZStack {
            Color.card
            if cutout {
                Image("crayon-mango").resizable().frame(width: 260, height: 210).opacity(0.55).offset(y: 9)
                peeking
                Plate()
                BittenFood(image: image, bites: bites, fills: false)
                    .frame(width: Self.foodSize, height: Self.foodSize)
                    .rotationEffect(.degrees(-6))
                    .shadow(color: .black.opacity(0.14), radius: 4, y: 6)
            } else {
                BittenFood(image: image, bites: bites, fills: true)
                peeking
            }
        }
        .frame(width: Self.size.width, height: Self.size.height)
    }
}

struct Plate: View {
    var body: some View {
        Circle().fill(.white).frame(width: 256, height: 256)
            .shadow(color: .black.opacity(0.06), radius: 5, y: 6)
            .overlay { Circle().strokeBorder(Color.ink, lineWidth: 1.4) }
            .overlay { Circle().strokeBorder(Color(hex: 0xD6D6D6), lineWidth: 1.2).padding(17.4) }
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
                for nibble in nibbles { layer.stroke(nibble, with: .color(.ink), lineWidth: 2.8) }
                layer.blendMode = .destinationOut
                for nibble in nibbles { layer.fill(nibble, with: .color(.black)) }
            }
        }
    }
}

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
