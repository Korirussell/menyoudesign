import SwiftUI

struct TeachScreen: View {
    @Environment(AppState.self) private var app
    private static let plate = CGSize(width: 320, height: 250)

    var body: some View {
        if let teaching = app.teaching {
            VStack(spacing: 0) {
                if !teaching.isNew { TopBar { app.leaveTeaching() }.padding(.horizontal, -18) }
                BigTitle(words: "Teach your chef to talk").padding(.top, teaching.isNew ? 22 : 0)
                Text(teaching.isDone ? "Your chef says what you type in your own gibberish. Tap a sound to hear it, or hold it to redo it." : "Hold each sound and say it once. Your chef mixes the three into your own gibberish and says what you type.").font(.archivo(15)).lineSpacing(2).frame(maxWidth: .infinity, alignment: .leading).padding(.top, 8)
                chef(teaching).padding(.top, 10)
                HStack(spacing: 12) { ForEach(Syllable.names, id: \.self) { SoundButton(name: $0, teaching: teaching) } }.padding(.top, 6)
                Spacer(minLength: 8)
                if teaching.isDone {
                    SqueakSlider().padding(.bottom, 4)
                    HStack {
                        Button("Hear it again") { app.tryVoice() }.buttonStyle(.clear)
                        if teaching.isNew { Button("Skip") { app.leaveTeaching() }.buttonStyle(.clear) }
                    }
                    .padding(.bottom, 8)
                    Button(teaching.isNew ? "That's my voice" : "Keep these sounds") { app.keepSounds() }.buttonStyle(.main).disabled(app.busy)
                } else if teaching.isNew {
                    Button("Skip, use the house voice") { app.leaveTeaching() }.buttonStyle(.second)
                }
                Text("Only for your chef. Delete them any time in You.").font(.archivo(13)).foregroundStyle(Color.soft).multilineTextAlignment(.center).padding(.top, 10).padding(.bottom, 8)
            }
            .padding(.horizontal, 18)
            .onCloth(cloth)
            .onDisappear { app.dropSound() }
        }
    }

    private var cloth: UInt32 { app.feed.map { $0.cloth(of: $0.me) } ?? Cloth.plain }

    private func chef(_ teaching: Teaching) -> some View {
        ZStack {
            ServedPlate(picture: nil, plate: .porcelain).scaleEffect(0.6).offset(y: 22)
            ChefHead(face: app.face(app.feed?.me ?? ""), size: 112, mouth: app.mouth).offset(y: 40)
        }
        .frame(width: Self.plate.width, height: Self.plate.height)
        .overlay(alignment: .top) { if let words = bubble(teaching) { Bubble(text: words).transition(.scale(scale: 0.8).combined(with: .opacity)) } }
        .animation(.spring(duration: 0.3, bounce: 0.35), value: bubble(teaching))
        .shrinksToFit(Self.plate)
    }

    private func bubble(_ teaching: Teaching) -> String? {
        if let name = teaching.holding { return "say “\(name)”" }
        if !teaching.saying.isEmpty { return teaching.saying }
        return teaching.next.map { "hold “\($0)” and say it" }
    }
}

private struct SoundButton: View {
    @Environment(AppState.self) private var app
    let name: String
    let teaching: Teaching
    @GestureState private var held = false
    private static let size = 92.0

    private var live: Bool { teaching.holding == name }
    private var taught: Bool { teaching.sounds[name] != nil }

    var body: some View {
        VStack(spacing: 6) {
            Text(name).font(Font(Archivo.cut(34, weight: 900))).tracking(-1.6)
                .foregroundStyle(live ? .white : taught ? .paper : Color.ink)
                .frame(width: Self.size, height: Self.size)
                .background { Circle().fill(live ? Color.tomato : taught ? .ink : .paper.opacity(0.6)).background { Circle().fill(Color.tomato.opacity(live ? 0.28 : 0)).padding(live ? -14 * app.mouth.loud : 0) } }
                .overlay { if !taught, !live { Circle().strokeBorder(Color.ink, style: StrokeStyle(lineWidth: 2, dash: [5, 5])) } }
            Text(live ? "listening" : taught ? "tap to hear" : "hold").font(.archivo(13, 600)).foregroundStyle(Color.soft)
        }
        .frame(maxWidth: .infinity).contentShape(.rect)
        .onTapGesture { app.hear(name) }
        .gesture(LongPressGesture(minimumDuration: 0.15).sequenced(before: DragGesture(minimumDistance: 0)).updating($held) { value, held, _ in if case .second(true, _) = value { held = true } })
        .onChange(of: held) { _, now in now ? app.holdSound(name) : app.letGoOfSound() }
        .sensoryFeedback(.impact, trigger: live)
        .accessibilityElement(children: .ignore).accessibilityLabel("Hold and say \(name)").accessibilityValue(taught ? "recorded" : "not recorded").accessibilityAddTraits(.isButton)
    }
}
