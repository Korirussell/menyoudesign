import AVFoundation
import SwiftUI

struct SaidAloud: View {
    @Environment(AppState.self) private var app
    let line: any Line
    let clip: String
    @State private var sound: Data?
    @State private var levels: [Double] = []
    @State private var length = 0.0

    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            ScrubWave(clip: clip, levels: levels, length: length, ready: load, play: { Task { if await fetch() { play() } else { app.say("Couldn't play that one. Try again") } } })
            if let words = line.words { Text(words).font(.archivo(16)).fixedSize(horizontal: false, vertical: true) }
        }
        .task(id: line.recording) {
            levels = line.levels ?? []
            length = Double(levels.count) * Mouth.levelMs / 1000
            _ = await fetch()
        }
    }

    private func fetch() async -> Bool {
        if sound != nil { return true }
        guard let path = line.recording, let file = try? await app.pantry.file(path, from: app.kitchen) else { return false }
        let known = line.levels
        let heard = await Task.detached { () -> (Data, [Double], Double)? in
            guard let sound = try? Data(contentsOf: file), let player = try? AVAudioPlayer(data: sound) else { return nil }
            return (sound, known ?? Loudness.levels(in: sound), player.duration)
        }.value
        guard let heard else { return false }
        (sound, levels, length) = heard
        return true
    }

    private func load() async -> Bool {
        guard await fetch(), let sound else { return false }
        return (try? app.notes.load(sound, as: clip, levels: levels)) != nil
    }

    private func play() {
        guard let sound else { return }
        app.play(sound, as: clip, levels: levels) { if line.who != app.feed?.me { app.heardSomeone() } }
    }
}
