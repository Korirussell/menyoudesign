import SwiftUI
import WidgetKit

struct ServingView: View {
    let moment: Serving.Moment

    var body: some View {
        switch moment {
        case .dish(let plated): WidgetFace(dish: plated.dish, cook: plated.cook, image: plated.image, feed: plated.feed, clean: plated.clean) { ChompButton(plated: plated) }.widgetURL(URL(string: "menyou://dish/" + plated.dish.id))
        case .quiet: WidgetNote(title: "Kitchen's quiet", words: "Friends' new dishes land here")
        case .signedOut: WidgetNote(title: "MenYou", words: "Open the app to join your group")
        }
    }
}

private struct ChompButton: View {
    let plated: Plated
    private var fare: Fare { plated.dish.fare }

    var body: some View {
        if plated.chomped || plated.clean {
            mark(done: true).accessibilityElement().accessibilityLabel(fare.bitten.capitalized)
        } else {
            Button(intent: ChompIntent(dish: plated.dish.id, size: fare.quick)) { mark(done: false).padding(8).contentShape(.rect) }
                .buttonStyle(.plain).padding(-8).accessibilityLabel(fare.bite.capitalized)
        }
    }

    @ViewBuilder private func mark(done: Bool) -> some View {
        if plated.dish.isDrink { SipGlass(gone: done ? plated.mine.drained : 0, done: done) } else { Teeth(shut: done) }
    }
}
