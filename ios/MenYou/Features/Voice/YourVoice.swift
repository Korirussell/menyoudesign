import SwiftUI

struct YourVoice: View {
    @Environment(AppState.self) private var app

    private var hasSounds: Bool { app.me?.sounds != nil }

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            SheetTitle(words: "Your chef's voice", size: 28)
            Text(hasSounds ? "Your own sounds. They say everything you type." : "The house voice, tuned just for you. It says everything you type.").font(.archivo(15)).lineSpacing(3).padding(.top, 8).padding(.bottom, 14)
            row("Hear your chef") { app.hearMyChef() }
            SqueakSlider(showsHead: true).padding(.horizontal, 18).padding(.vertical, 12).background(Color.paper.opacity(0.6), in: .rect(cornerRadius: 20)).padding(.bottom, 6)
            if hasSounds, app.me?.squeak != nil { MoreSounds() }
            if app.me?.takesSounds == true {
                row(hasSounds ? "Record ba, ki and mo again" : "Record your own sounds") { app.teach(isNew: false) }
                if hasSounds { row("Delete your sounds") { app.sheet = .forgetSounds } }
            }
        }
    }

    private func row(_ name: String, _ tap: @escaping () -> Void) -> some View {
        Button(action: tap) {
            Text(name).font(.archivo(16, 600)).frame(maxWidth: .infinity, alignment: .leading)
                .padding(.horizontal, 18).frame(minHeight: 56).background(Color.paper.opacity(0.6), in: .rect(cornerRadius: 20)).contentShape(.rect)
        }
        .buttonStyle(.plain).padding(.bottom, 6)
    }
}

struct ForgetSoundsSheet: View {
    @Environment(AppState.self) private var app

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            SheetTitle(words: "Delete your sounds?", size: 30)
            Text("Your recordings are deleted right away. Your chef goes back to the house voice, and you can record new ones any time.").font(.archivo(16)).foregroundStyle(Color.soft).lineSpacing(3).padding(.top, 12)
            Button("Delete my sounds") { app.forgetSounds() }.buttonStyle(.main).padding(.top, 22)
            Button("Keep them") { app.sheet = nil }.buttonStyle(.clear).padding(.top, 10)
        }
    }
}
