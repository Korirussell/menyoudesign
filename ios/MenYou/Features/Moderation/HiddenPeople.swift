import SwiftUI

struct HiddenPeople: View {
    @Environment(AppState.self) private var app

    var body: some View {
        let hidden = (app.feed?.hidden ?? []).compactMap(app.member)
        if !hidden.isEmpty {
            VStack(alignment: .leading, spacing: 0) {
                Text("Hidden people").font(.inter(16, .medium)).padding(.top, 28)
                Text("You don't see their dishes, reviews or comebacks. They aren't told.").font(.inter(13)).foregroundStyle(Color.quiet).padding(.top, 6)
                ForEach(hidden) { person in
                    HStack(spacing: 10) {
                        ChefHead(face: app.face(person.id), size: 30)
                        Text(person.name).font(.inter(14)).lineLimit(1)
                        Spacer()
                        Button("Bring back") { app.bringBack(chef: person.id) }.font(.inter(13, .medium)).underline().frame(minHeight: 44)
                            .accessibilityLabel("Bring back \(person.name)")
                    }
                    .padding(.top, 8)
                }
            }
        }
    }
}
