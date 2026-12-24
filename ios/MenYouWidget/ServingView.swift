import SwiftUI
import WidgetKit

struct ServingView: View {
    let moment: Serving.Moment

    var body: some View {
        switch moment {
        case .dish(let plated): PlatedView(plated: plated).widgetURL(URL(string: "menyou://dish/" + plated.dish.id))
        case .quiet: Note(title: "Kitchen's quiet", words: "Friends' new dishes land here")
        case .signedOut: Note(title: "MenYou", words: "Open the app to join your group")
        }
    }
}

private struct PlatedView: View {
    let plated: Plated
    private var dish: Dish { plated.dish }

    var body: some View {
        VStack(spacing: 0) {
            GeometryReader { space in
                DishPicture(image: plated.image, plate: dish.plateStyle, stickers: plated.clean ? [] : dish.stickers ?? [], bites: dish.isDrink ? [] : bites, clean: plated.clean, dregs: dish.isDrink ? Color(hex: outline.sauce) : nil)
                    .scaleEffect(space.size.width / DishPicture.size.width * (dish.isCutout || plated.clean ? 0.9 : 1))
                    .position(x: space.size.width / 2, y: space.size.height / 2)
            }
            .clipped()
            HStack(spacing: 6) {
                VStack(alignment: .leading, spacing: 1) {
                    Text(plated.cook).font(.inter(12.5, .medium))
                    Text(dish.name).font(.inter(10)).foregroundStyle(Color.quiet)
                }
                .lineLimit(1)
                Spacer(minLength: 0)
                chomp
            }
            .padding(.leading, 14).padding(.trailing, 10)
            .frame(height: 48)
            .background(.paper)
        }
    }

    @ViewBuilder private var chomp: some View {
        if plated.chomped || plated.clean {
            Text(dish.fare.bitten.capitalized).font(.inter(11.5, .medium)).foregroundStyle(Color.quiet).fixedSize()
        } else {
            Button(intent: ChompIntent(dish: dish.id, size: dish.fare.quick)) {
                Text(dish.fare.bite.capitalized).font(.inter(12, .medium)).foregroundStyle(.paper).fixedSize()
                    .padding(.horizontal, 12).frame(height: 32).background(Color.ink, in: .capsule)
            }
            .buttonStyle(.plain)
        }
    }

    private var outline: FoodOutline { plated.image.map(FoodOutline.init) ?? .rough }

    private var bites: [Bite] {
        let outline = outline
        return dish.bites.enumerated().map { dish.mark($0, size: dish.bite(by: $1), on: outline) }
    }
}

private struct Note: View {
    let title, words: String

    var body: some View {
        VStack(spacing: 6) {
            Image("chef-closed").resizable().scaledToFit().frame(height: 54)
            Text(title).font(.hand(22))
            Text(words).font(.inter(11)).foregroundStyle(Color.quiet)
        }
        .multilineTextAlignment(.center).padding(14)
    }
}
