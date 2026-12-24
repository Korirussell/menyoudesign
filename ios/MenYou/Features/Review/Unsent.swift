import SwiftUI

struct Unsent: View {
    @Environment(AppState.self) private var app
    let dish: Dish

    var body: some View {
        ForEach(app.drafts.filter { $0.dish == dish.id && $0.fate != .sending }) { draft in
            HStack(spacing: 14) {
                Text(draft.fate == .retrying ? "Sending…" : "Your \(draft.ask) didn't send").font(.inter(13)).foregroundStyle(Color.soft)
                Spacer(minLength: 0)
                if draft.fate == .failed {
                    Button("Throw away") { app.throwAway(draft) }.foregroundStyle(Color.quiet)
                    Button("Try again") { app.send(draft) }.underline()
                }
            }
            .font(.inter(13, .medium)).frame(minHeight: 44).padding(.horizontal, 14)
            .overlay { RoundedRectangle(cornerRadius: 14).strokeBorder(Color.edge, lineWidth: 1.2) }
            .padding(.top, 8)
        }
    }
}
