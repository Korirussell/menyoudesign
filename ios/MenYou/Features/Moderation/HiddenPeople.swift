import SwiftUI

struct HiddenPeople: View {
    @Environment(AppState.self) private var app

    var body: some View {
        let hidden = (app.feed?.hidden ?? []).compactMap(app.member)
        if !hidden.isEmpty {
            VStack(alignment: .leading, spacing: 0) {
                SheetTitle(words: "Hidden people", size: 28).padding(.top, 34)
                Text("You don't see their dishes, reviews or comebacks. They aren't told.").font(.archivo(15)).foregroundStyle(Color.soft).padding(.top, 6)
                ForEach(hidden) { person in
                    HStack(spacing: 10) {
                        ChefHead(face: app.face(person.id), size: 30)
                        Text(person.name).font(.archivo(16, 600)).lineLimit(1)
                        Spacer()
                        Button("Bring back") { app.bringBack(chef: person.id) }.buttonStyle(.plain).font(.archivo(15, 700)).underline().frame(minHeight: 44)
                            .accessibilityLabel("Bring back \(person.name)")
                    }
                    .padding(.top, 8)
                }
            }
        }
    }
}
