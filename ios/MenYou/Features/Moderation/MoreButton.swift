import SwiftUI

struct MoreButton: View {
    @Environment(AppState.self) private var app
    let thing: Thing
    var size: CGFloat = 44
    @State private var asking = false

    private var mine: Bool { thing.maker == app.feed?.me }
    private var maker: String { app.name(of: thing.maker) }

    private var question: String {
        guard mine else { return "Reported things go to Kori and are hidden for you. Nobody in the group is told." }
        switch thing {
        case .dish: return "Delete this dish and its reviews?"
        case .review: return "Delete your review? The comebacks under it go too."
        case .comeback: return "Delete your comeback?"
        }
    }

    var body: some View {
        Button { asking = true } label: {
            Image("icon-more").foregroundStyle(Color.faint).frame(width: size, height: size).contentShape(.rect)
        }
        .accessibilityLabel(mine ? "Delete \(thing.kind == "dish" ? "this" : "your") \(thing.kind)" : "Report or hide \(maker)'s \(thing.kind)")
        .confirmationDialog(question, isPresented: $asking, titleVisibility: .visible) {
            if mine {
                Button("Delete it", role: .destructive) { app.delete(thing) }
            } else {
                Button("Report this \(thing.kind)", role: .destructive) { app.report(thing) }
                Button("Hide this \(thing.kind)") { app.hide(thing) }
                Button("Report \(maker)", role: .destructive) { app.report(chef: thing.maker) }
                Button("Hide \(maker)") { app.hide(chef: thing.maker) }
            }
        }
    }
}
