import SwiftUI

struct MoreSounds: View {
    @Environment(AppState.self) private var app
    private static let columns = Array(repeating: GridItem(.flexible(), spacing: 10), count: 4)

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text("Your sounds").font(.archivo(16, 600))
            Text(Syllable.extras.allSatisfy { app.me?.sounds?[$0] != nil } ? "All eight are in. Your chef uses every one." : "Hold a dashed one and say it. More sounds, more to say.").font(.archivo(14)).foregroundStyle(Color.soft)
            LazyVGrid(columns: Self.columns, spacing: 10) { ForEach(Syllable.all, id: \.self) { KeptSound(name: $0) } }
        }
        .padding(.horizontal, 18).padding(.vertical, 14).background(Color.paper.opacity(0.6), in: .rect(cornerRadius: 20)).padding(.bottom, 6)
    }
}

private struct KeptSound: View {
    @Environment(AppState.self) private var app
    let name: String
    @GestureState private var held = false
    @State private var asking = false
    private static let size = 60.0

    private var isExtra: Bool { Syllable.extras.contains(name) }
    private var kept: Bool { app.me?.sounds?[name] != nil }
    private var live: Bool { app.adding == name }

    var body: some View {
        Text(name).font(Font(Archivo.cut(21, weight: 900))).tracking(-0.8)
            .foregroundStyle(live ? .white : kept ? .paper : Color.ink)
            .frame(width: Self.size, height: Self.size)
            .background { Circle().fill(live ? Color.tomato : kept ? .ink : .clear).background { Circle().fill(Color.tomato.opacity(live ? 0.28 : 0)).padding(live ? -10 * app.mouth.loud : 0) } }
            .overlay { if !kept, !live { Circle().strokeBorder(Color.ink, style: StrokeStyle(lineWidth: 1.8, dash: [4, 4])) } }
            .contentShape(.circle)
            .onTapGesture { kept ? app.hearKept(name) : app.say("Hold it and say “\(name)”") }
            .gesture(LongPressGesture(minimumDuration: 0.2).sequenced(before: DragGesture(minimumDistance: 0)).updating($held) { value, held, _ in if case .second(true, _) = value { held = true } }, isEnabled: isExtra)
            .onChange(of: held) { _, now in now ? app.addSound(name) : app.keepAdded() }
            .sensoryFeedback(.impact, trigger: live)
            .overlay(alignment: .topTrailing) {
                if isExtra, kept, !live {
                    Button { asking = true } label: { Icon.close.frame(width: 9, height: 9).padding(5).foregroundStyle(Color.ink).background(Color.paper, in: .circle).padding(8).contentShape(.rect) }
                        .buttonStyle(.plain).offset(x: 12, y: -12).accessibilityLabel("Delete \(name)")
                }
            }
            .accessibilityElement(children: .contain).accessibilityLabel(isExtra ? "Hold and say \(name)" : "Hear \(name)").accessibilityValue(kept ? "recorded" : "not recorded").accessibilityAddTraits(.isButton)
            .confirmationDialog("Delete “\(name)”?", isPresented: $asking, titleVisibility: .visible) { Button("Delete it", role: .destructive) { app.drop(name) } }
    }
}

extension AppState {
    func addSound(_ name: String) {
        guard adding == nil, !busy else { return }
        listen(for: name, isHeld: { self.adding == name }, hold: { self.adding = name }, letGo: keepAdded)
    }

    func keepAdded() {
        guard let name = adding else { return }
        adding = nil
        recordTask?.cancel()
        busyWith {
            guard let sound = await self.catchSound(name) else { return self.missed(name) }
            try await self.kitchen.ask("sounds", files: [Upload(name: name, type: "audio/mp4", data: sound.file)])
            await self.refreshQuietly()
            self.play(sound, called: name)
        }
    }

    func hearKept(_ name: String) {
        guard let path = me?.sounds?[name] else { return }
        Task {
            guard let file = try? await pantry.file(path, from: kitchen), let clip = await Task.detached(operation: { Syllable.clip(from: file) }).value else { return say("Couldn't play that one. Try again") }
            play(Teaching.Sound(clip: clip, file: Data()), called: name)
        }
    }

    func drop(_ name: String) {
        busyWith {
            try await self.kitchen.ask("sounds", ["drop": [name]])
            await self.refreshQuietly()
            self.say("“\(name)” is deleted")
        }
    }
}
