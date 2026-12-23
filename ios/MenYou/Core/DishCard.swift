import SwiftUI

struct DishPicture: View {
    static let size = CGSize(width: 358, height: 292)
    static let foodSize = 196.0
    let image: UIImage?
    let cutout: Bool
    var bites: [Bite] = []
    var clean = false
    var peeking: AnyView?

    var body: some View {
        ZStack {
            Color.card
            if clean {
                Image("crayon-mango").resizable().frame(width: 260, height: 210).opacity(0.55).offset(y: 9)
                peeking
                CleanPlate()
            } else if cutout {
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

struct CleanPlate: View {
    @State private var shining = false
    private static let sparkle = VectorPath("M20 2Q22 18 38 20Q22 22 20 38Q18 22 2 20Q18 18 20 2Z", in: CGSize(width: 40, height: 40))

    var body: some View {
        Plate()
            .overlay {
                Capsule().fill(.white).frame(width: 34, height: 340).rotationEffect(.degrees(28)).offset(x: shining ? 220 : -220).blur(radius: 5)
                    .frame(width: 252, height: 252).background(Color(hex: 0xEDF4F8)).clipShape(.circle).blendMode(.multiply)
            }
            .overlay { Text("clean plate").font(.hand(34)).foregroundStyle(Color.ink) }
            .overlay { sparkle(34).offset(x: 78, y: -70) }
            .overlay { sparkle(20).offset(x: 102, y: -38) }
            .overlay { sparkle(24).offset(x: -84, y: 66) }
            .onAppear { withAnimation(.easeInOut(duration: 1.1).delay(0.2)) { shining = true } }
            .accessibilityElement().accessibilityLabel("Clean plate")
    }

    private func sparkle(_ size: Double) -> some View {
        Self.sparkle.fill(Color.mango).overlay { Self.sparkle.stroke(Color.ink, lineWidth: 1.2) }
            .frame(width: size, height: size).scaleEffect(shining ? 1 : 0.2).rotationEffect(.degrees(shining ? 0 : -60))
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
