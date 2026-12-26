import AVFoundation
import SwiftUI

@Observable @MainActor
final class NotePlayer {
    private(set) var clip: String?
    private(set) var isPlaying = false
    private(set) var at = 0.0
    private(set) var length = 0.0
    @ObservationIgnored private var player: AVAudioPlayer?
    @ObservationIgnored private var bit: AVAudioPlayer?
    @ObservationIgnored private var samples: [Float] = []
    @ObservationIgnored private var lastBit = ContinuousClock.now - .seconds(1)
    @ObservationIgnored private var ticking: Task<Void, Never>?
    @ObservationIgnored private var levels: [Double] = []
    private static let step = Duration.milliseconds(33), bitEvery = Duration.milliseconds(70), bitLasts = 0.085, fade = 0.012, nearlyDone = 0.05

    func isOn(_ clip: String) -> Bool { self.clip == clip && isPlaying }
    func place(in clip: String) -> Double { self.clip == clip ? at : 0 }

    func load(_ sound: Data, as clip: String, levels: [Double]) throws {
        guard self.clip != clip else { return }
        pause()
        let player = try AVAudioPlayer(data: sound)
        player.prepareToPlay()
        (self.clip, self.player, self.levels, length, at, samples) = (clip, player, levels, player.duration, 0, [])
        Task {
            let heard = await Task.detached { Loudness.samples(in: sound) }.value
            if self.clip == clip { samples = heard }
        }
    }

    func play(_ mouth: Mouth, whenDone: @escaping () -> Void = {}) {
        guard let player else { return }
        pause()
        if at >= length - Self.nearlyDone { at = 0 }
        Ears.playing(evenOnSilent: true)
        player.currentTime = at
        player.play()
        isPlaying = true
        ticking = Task {
            var beat = -1
            while !Task.isCancelled {
                if !player.isPlaying { break }
                at = player.currentTime
                let now = Int(at * 1000 / Mouth.levelMs)
                if now != beat {
                    beat = now
                    mouth.follow(levels.indices.contains(now) ? levels[now] : 0)
                }
                try? await Task.sleep(for: Self.step)
            }
            guard !Task.isCancelled else { return }
            mouth.shut()
            isPlaying = false
            at = 0
            whenDone()
        }
    }

    func pause() {
        ticking?.cancel()
        ticking = nil
        if isPlaying { at = player?.currentTime ?? at }
        player?.pause()
        isPlaying = false
    }

    func forget() {
        pause()
        bit?.stop()
        (clip, player, bit, samples, at, length) = (nil, nil, nil, [], 0, 0)
    }

    func seek(to spot: Double, heard: Bool) {
        at = max(0, min(length, spot))
        guard heard, ContinuousClock.now - lastBit > Self.bitEvery, let sound = Self.bit(of: samples, at: at) else { return }
        lastBit = .now
        Ears.playing(evenOnSilent: true)
        bit = try? AVAudioPlayer(data: sound)
        bit?.play()
    }

    nonisolated static func bit(of samples: [Float], at spot: Double) -> Data? {
        let long = Int(bitLasts * Gibberish.rate), soft = fade * Gibberish.rate, start = max(0, min(samples.count - long, Int(spot * Gibberish.rate)))
        guard samples.count > long else { return nil }
        return Wave.file(samples[start..<(start + long)].enumerated().map { i, level in level * Float(min(1, Double(i) / soft, Double(long - i) / soft)) }, rate: Gibberish.rate)
    }
}

enum Loudness {
    static func samples(in sound: Data) -> [Float] {
        let here = URL.temporaryDirectory.appending(path: UUID().uuidString + ".m4a")
        defer { try? FileManager.default.removeItem(at: here) }
        guard (try? sound.write(to: here)) != nil else { return [] }
        return Syllable.read(here, at: Gibberish.rate) ?? []
    }

    static func levels(in sound: Data) -> [Double] {
        let all = samples(in: sound), step = Int(Gibberish.rate * Mouth.levelMs / 1000)
        return stride(from: 0, to: all.count, by: step).map { from in
            let part = all[from..<min(all.count, from + step)]
            return min(1, Double((part.reduce(Float(0)) { $0 + $1 * $1 } / Float(part.count)).squareRoot()) * 5)
        }
    }

    static func bars(_ count: Int, from levels: [Double]) -> [Double] {
        guard !levels.isEmpty else { return Array(repeating: 0.3, count: count) }
        let top = max(0.05, levels.max() ?? 0)
        return (0..<count).map { i in
            let spot = (Double(i) + 0.5) / Double(count) * Double(levels.count) - 0.5, left = max(0, Int(spot.rounded(.down))), right = min(levels.count - 1, left + 1), part = max(0, spot - Double(left))
            return (levels[left] * (1 - part) + levels[right] * part) / top
        }
    }
}
