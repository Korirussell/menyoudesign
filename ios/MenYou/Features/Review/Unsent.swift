import SwiftUI

struct Unsent: View {
    @Environment(AppState.self) private var app
    let dish: Dish

    var body: some View {
        ForEach(app.drafts.filter { $0.dish == dish.id && $0.fate != .sending }) { draft in
            HStack(spacing: 14) {
                Text(draft.fate == .retrying ? "Sending…" : "Your \(draft.ask == "comeback" ? "reply" : draft.ask) didn't send").foregroundStyle(Color.soft)
                Spacer(minLength: 0)
                if draft.fate == .failed {
                    Button("Throw away") { app.throwAway(draft) }.foregroundStyle(Color.soft)
                    Button("Try again") { app.send(draft) }.underline()
                }
            }
            .buttonStyle(.plain).font(.archivo(14, 600)).frame(minHeight: 48).padding(.horizontal, 18)
            .background(Color.paper.opacity(0.85), in: .capsule)
            .padding(.top, 8)
        }
    }
}
