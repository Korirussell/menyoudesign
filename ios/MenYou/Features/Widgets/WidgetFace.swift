import SwiftUI
import WidgetKit

struct WidgetFace<Mark: View>: View {
    let dish: Dish
    let cook: String
    let image: UIImage?
    var clean = false
    @ViewBuilder let mark: Mark
    @Environment(\.widgetRenderingMode) private var mode
    private static var side: Double { 170 }

    var body: some View {
        GeometryReader { space in
            let u = space.size.width / Self.side
            ZStack(alignment: .topLeading) {
                plate.scaleEffect(u * (dish.isCutout || clean ? 0.445 : 0.4)).position(x: space.size.width * 0.5, y: 60 * u)
                HStack(alignment: .bottom, spacing: 4 * u) {
                    VStack(alignment: .leading, spacing: 0) {
                        Text(cook).font(Font(Archivo.cut(12.5 * u, weight: 700))).lineLimit(1)
                        Text(dish.name.loose).font(Font(Archivo.giant(18 * u))).tracking(-0.75 * u).lineSpacing(-3 * u).lineLimit(2).minimumScaleFactor(0.75)
                    }
                    Spacer(minLength: 0)
                    mark.frame(width: 40 * u, height: 40 * u)
                }
                .padding(.leading, 13 * u).padding(.trailing, 11 * u).padding(.bottom, 11 * u)
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottomLeading)
            }
        }
    }

    private var picture: some View {
        let outline = image.map(FoodOutline.init) ?? .rough
        return DishPicture(image: image, plate: dish.plateStyle, stickers: clean ? [] : dish.stickers ?? [], bites: dish.isDrink ? [] : dish.bites.enumerated().map { dish.mark($0, size: dish.bite(by: $1), on: outline) }, clean: clean, dregs: dish.isDrink ? Color(hex: outline.sauce) : nil)
    }

    @ViewBuilder private var plate: some View {
        if #available(iOS 18, *), mode == .accented, let still = ImageRenderer(content: picture).sharp { Image(uiImage: still).widgetAccentedRenderingMode(.fullColor) } else { picture }
    }
}

@MainActor private extension ImageRenderer {
    var sharp: UIImage? {
        scale = 2
        return uiImage
    }
}

struct WidgetNote: View {
    let title, words: String

    var body: some View {
        GeometryReader { space in
            let u = space.size.width / 170
            VStack(alignment: .leading, spacing: 5 * u) {
                Image("chef-closed").resizable().scaledToFit().frame(height: 52 * u).overlay(alignment: .top) { HatView(color: .mango).frame(width: 34 * u).rotationEffect(.degrees(-8)).offset(x: -2 * u, y: -17 * u) }.padding(.top, 18 * u)
                Spacer(minLength: 0)
                Text(title.loose).font(Font(Archivo.giant(25 * u))).tracking(-1.45 * u).lineLimit(1).minimumScaleFactor(0.7)
                Text(words).font(Font(Archivo.cut(12.5 * u, weight: 600))).fixedSize(horizontal: false, vertical: true)
            }
            .padding(13 * u).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        }
    }
}
