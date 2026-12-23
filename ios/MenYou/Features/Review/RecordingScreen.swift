import SwiftUI

struct RecordingScreen: View {
    @Environment(AppState.self) private var app
    let recording: Recording
    var body: some View {
        VStack(spacing: 0) {
            Text("Reviewing \(app.name(of: recording.dish.who))'s dish").font(.inter(16, .medium)).frame(maxWidth: .infinity, alignment: .leading).padding(.horizontal, 18).padding(.top, 11)
            HStack(alignment: .center, spacing: 20) {
                SmallDish(dish: recording.dish, size: 150)
                StickChef(face: app.face(app.feed?.me ?? ""), mouth: app.mouth, size: 104)
            }
            .frame(height: 300).offset(x: recording.slide * 0.4)
            Waveform(recording: recording).padding(.top, 20)
            StarterReading(dish: recording.dish).padding(.top, 20)
            Spacer()
            ZStack {
                Image("crayon-mic").resizable()
                Circle().fill(Color.ink).frame(width: 70, height: 70)
                Image("icon-mic").resizable().frame(width: 30, height: 30).foregroundStyle(.white)
            }
            .frame(width: 96, height: 96)
            Text(recording.hint).font(.inter(13)).padding(.top, 12).padding(.bottom, 14)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Color.white.ignoresSafeArea())
    }
}

struct Waveform: View {
    let recording: Recording
    private static let bars = 24

    var body: some View {
        VStack(spacing: 8) {
            HStack(spacing: 3) {
                ForEach(0..<Self.bars, id: \.self) { i in
                    let at = recording.levels.count - Self.bars + i
                    Capsule().fill(Color.ink).frame(width: 2, height: 4 + 36 * (at >= 0 ? recording.levels[at] : 0))
                }
            }
            .frame(height: 40)
            Text("0:" + String(format: "%02d", Int(recording.ms / 1000))).font(.inter(34, .light)).monospacedDigit().tracking(1)
        }
    }
}

private struct StarterReading: View {
    let dish: Dish

    var body: some View {
        VStack(spacing: 8) {
            ForEach(StarterLines.lines(for: dish), id: \.mood) { line in
                HStack(spacing: 8) {
                    Text(line.mood.name).font(.inter(12)).foregroundStyle(Color.faint)
                    Text(line.text).font(.inter(13.5)).foregroundStyle(Color(hex: 0x555555))
                }
            }
        }
    }
}

struct SmallDish: View {
    @Environment(AppState.self) private var app
    let dish: Dish
    let size: CGFloat

    var body: some View {
        if let image = app.pantry.images[dish.photo] {
            Image(uiImage: image).resizable().aspectRatio(contentMode: dish.isCutout ? .fit : .fill).frame(width: size, height: size).clipShape(.rect(cornerRadius: dish.isCutout ? 0 : 4))
        } else {
            Color.card.frame(width: size, height: size)
        }
    }
}

struct StickChef: View {
    enum Pose {
        case mic, carry
        var limbs: String {
            switch self {
            case .mic: "M20 2V22M20 22L13 38M20 22L27 38M20 8L28 12L24 2M20 8L10 18"
            case .carry: "M20 2V22M20 22L12 38M20 22L27 38M20 8L30 10L36 6M20 8L31 13L37 9"
            }
        }
    }
    let face: Face
    var mouth: Mouth?
    let size: CGFloat
    var pose = Pose.mic

    var body: some View {
        VStack(spacing: -size * 0.075) {
            ChefHead(face: face, size: size, mouth: mouth).zIndex(1)
            VectorPath(pose.limbs, in: CGSize(width: 40, height: 40)).stroke(Color.ink, style: StrokeStyle(lineWidth: size * 0.042, lineCap: .round, lineJoin: .round)).frame(width: size * 1.05, height: size * 1.05)
        }
    }
}
