import SwiftUI

struct Unkind: ViewModifier {
    @Environment(AppState.self) private var app

    func body(content: Content) -> some View {
        @Bindable var app = app
        content.confirmationDialog("Some of the written words can't go up", isPresented: Binding { app.unkind != nil } set: { if !$0 { app.unkind = nil } }, titleVisibility: .visible, presenting: app.unkind) { draft in
            Button("Send my voice without the words") {
                var bare = draft
                bare.body["words"] = nil
                app.send(bare)
            }
            Button("Record it again") {
                app.throwAway(draft)
                if let dish = app.feed?.dishes.first(where: { $0.id == draft.dish }) { app.sheet = .say(dish, to: draft.body["review"] as? String, words: "") }
            }
        }
    }
}
