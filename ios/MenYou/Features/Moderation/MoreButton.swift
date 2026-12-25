import SwiftUI

struct MoreButton: View {
    @Environment(AppState.self) private var app
    let thing: Thing
    var size: CGFloat = 44
    @State private var asking = false

    private var mine: Bool { thing.maker == app.feed?.me }
    private var maker: String { app.name(of: thing.maker) }

    private var question: String {
        guard mine else { return "Reports go to Kori. Nobody in the group is told." }
        switch thing {
        case .dish: return "Your dish"
        case .review: return "Delete your review? The comebacks under it go too."
        case .comeback: return "Delete your comeback?"
        case .photo: return "Take the photo off the table?"
        }
    }

    var body: some View {
        Button { asking = true } label: {
            Image("icon-more").foregroundStyle(Color.quiet).frame(width: size, height: size).contentShape(.rect)
        }
        .accessibilityLabel(mine ? thing.kind == "dish" ? "Your dish" : "Delete your \(thing.kind)" : "Report or hide \(maker)'s \(thing.kind)")
        .confirmationDialog(question, isPresented: $asking, titleVisibility: .visible) {
            if mine {
                if case .dish(let dish) = thing {
                    Button(dish.stickers?.isEmpty == false ? "Change stickers" : "Add stickers") { app.sheet = .stickers(dish) }
                    Button("Delete this dish and its reviews", role: .destructive) { app.delete(thing) }
                } else { Button("Delete it", role: .destructive) { app.delete(thing) } }
            } else {
                Button("Report this \(thing.kind)", role: .destructive) { app.report(thing) }
                Button("Hide this \(thing.kind)") { app.hide(thing) }
                Button("Report \(maker)", role: .destructive) { app.report(chef: thing.maker) }
                Button("Hide \(maker)") { app.hide(chef: thing.maker) }
            }
        }
    }
}
