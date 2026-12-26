import SwiftUI

struct NewestWords: View {
    @Environment(AppState.self) private var app
    let dish: Dish

    var body: some View {
        if let line = dish.newest {
            Button { app.readWords(of: dish) } label: {
                HStack(spacing: 8) {
                    (Text(app.name(of: line.who)).font(.archivo(15, 800)) + Text("  " + line.said).font(.archivo(15))).lineLimit(1)
                    Spacer(minLength: 0)
                    if dish.lines.count > 1 { Text("see all \(dish.lines.count)").font(.archivo(14, 600)).opacity(0.75).fixedSize() }
                }
                .frame(minHeight: 36).contentShape(.rect)
            }
            .buttonStyle(Tapped()).accessibilityIdentifier("newest words")
        }
    }
}
