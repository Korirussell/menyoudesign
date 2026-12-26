#if DEBUG
import AVFoundation

enum SampleSpeech {
    private static let folder = "reviews/spoken-", words = ["f2-sam": "how is there still any left?", "f3-noor": "you went WITHOUT me?"], pitches: [String: Float] = ["f2-sam": 0.8, "f3-noor": 1.35]
    private static let rambling = "ok so I walked in and I was not ready for this at all, look at it, look at the cheese, I need everybody to be quiet for one second, this is the best thing on this table"

    static func path(post: String, who: String) -> String? { words[post + "-" + who].map { _ in folder + post + "-" + who + ".m4a" } }

    @MainActor static func file(_ link: String) async -> Data? {
        guard link.hasPrefix(folder) else { return nil }
        let name = String(link.dropFirst(folder.count).prefix { $0 != "." })
        guard let said = words[name] else { return nil }
        return await spoken(said, pitch: pitches[name] ?? 1) ?? Syllable.pack(gibberish(said))
    }

    @MainActor static func standIn(seconds: Double) -> (Data, [Double])? {
        let whole = gibberish(rambling), wanted = Int(seconds * Gibberish.rate)
        guard !whole.isEmpty else { return nil }
        return Syllable.pack((0..<wanted).map { whole[$0 % whole.count] }, rate: Gibberish.rate).map { ($0, Loudness.levels(in: $0)) }
    }

    private static func gibberish(_ words: String) -> [Float] { Loudness.samples(in: Gibberish.speak(words, as: GibberishVoice(of: "ben")).sound) }

    @MainActor private static func spoken(_ said: String, pitch: Float) async -> Data? {
        let talker = AVSpeechSynthesizer(), line = AVSpeechUtterance(string: said.lowercased())
        line.voice = AVSpeechSynthesisVoice(language: "en-US")
        line.pitchMultiplier = pitch
        let tape = Tape()
        let sound: Data? = await withCheckedContinuation { done in
            tape.done = done
            talker.write(line) { tape.add($0) }
            DispatchQueue.main.asyncAfter(deadline: .now() + 5) { tape.finish() }
        }
        withExtendedLifetime(talker) {}
        return sound
    }

    private final class Tape: @unchecked Sendable {
        var done: CheckedContinuation<Data?, Never>?
        private let lock = NSLock()
        private var samples: [Float] = [], rate = 22050.0

        func add(_ buffer: AVAudioBuffer) {
            guard let page = buffer as? AVAudioPCMBuffer, page.frameLength > 0 else { return finish() }
            lock.withLock {
                rate = page.format.sampleRate
                if let sound = page.floatChannelData { samples += UnsafeBufferPointer(start: sound[0], count: Int(page.frameLength)) } else if let sound = page.int16ChannelData { samples += UnsafeBufferPointer(start: sound[0], count: Int(page.frameLength)).map { Float($0) / 32768 } }
            }
        }

        func finish() {
            let ready = lock.withLock { () -> CheckedContinuation<Data?, Never>? in
                defer { done = nil }
                return done
            }
            ready?.resume(returning: samples.count > Int(rate / 4) ? Syllable.pack(samples, rate: rate) : nil)
        }
    }
}
#endif
