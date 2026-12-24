import SwiftUI

struct Dock: View {
    @Environment(AppState.self) private var app

    private var home: (icon: Icon, name: String) {
        if app.tab != .feed { return (.feed, "Feed") }
        return app.wholeTable ? (.feed, "Back to one dish") : (.table, "See the whole table")
    }

    var body: some View {
        HStack(spacing: 10) {
            round(home.name) { home.icon.frame(width: 24, height: 24) } tap: {
                app.hush()
                if app.tab != .feed { app.tab = .feed } else if app.wholeTable { app.leavingTable = true } else if app.feed?.dishes.isEmpty == false { app.wholeTable = true }
            }
            .background { if app.wholeTable, app.tab == .feed { Circle().fill(Color.ink.opacity(0.12)) } }
            Button { app.openCamera() } label: {
                Icon.camera.frame(width: 27, height: 27).foregroundStyle(.white).frame(width: 60, height: 60).background(Color.tomato, in: .circle)
            }
            .accessibilityLabel("Post a dish")
            round("You") { ChefHead(face: app.face(app.feed?.me ?? ""), size: 36).offset(y: 6) } tap: {
                app.hush()
                app.wholeTable = false
                app.tab = .you
            }
            .background { if app.tab == .you { Circle().fill(Color.ink.opacity(0.12)) } }
        }
        .buttonStyle(.plain)
        .padding(6)
        .background { Capsule().fill(Color.paper.opacity(0.8)).background(.ultraThinMaterial, in: .capsule).shadow(color: .black.opacity(0.13), radius: 12, y: 8) }
        .overlay { Capsule().strokeBorder(Color.ink.opacity(0.09), lineWidth: 1) }
    }

    private func round(_ name: String, @ViewBuilder _ picture: () -> some View, tap: @escaping () -> Void) -> some View {
        Button(action: tap) { picture().frame(width: 52, height: 52).contentShape(.circle) }.accessibilityLabel(name)
    }
}
