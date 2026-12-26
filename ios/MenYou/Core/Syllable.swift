import AVFoundation

enum Syllable {
    static let names = ["ba", "ki", "mo"], extras = ["wee", "nom", "yah", "boo", "pip"], all = names + extras, longest = 1.4, shortest = 0.2
    private static let tapeRate = 44100.0, gate: Float = 0.12, faintest: Float = 0.02, loudness: Float = 0.17, peakest: Float = 0.95

    static func clean(_ tape: Data) -> (clip: [Float], file: Data)? {
        let here = URL.temporaryDirectory.appending(path: UUID().uuidString + ".m4a")
        defer { try? FileManager.default.removeItem(at: here) }
        guard (try? tape.write(to: here)) != nil, let clip = clip(from: here), let heard = read(here, at: tapeRate), let file = trim(heard, rate: tapeRate).flatMap({ pack($0) }) else { return nil }
        return (clip, file)
    }

    static func clip(from file: URL) -> [Float]? { read(file, at: Gibberish.rate).flatMap { trim($0, rate: Gibberish.rate) } }

    static func trim(_ sound: [Float], rate: Double) -> [Float]? {
        let step = Int(rate * 0.01), loudest = sound.reduce(Float(0)) { max($0, abs($1)) }
        guard loudest > faintest, let first = sound.firstIndex(where: { abs($0) > loudest * gate }), let last = sound.lastIndex(where: { abs($0) > loudest * gate }) else { return nil }
        let start = max(0, first - step * 2), end = min(sound.count, last + step * 4, start + Int(rate * longest)), kept = sound[start..<end]
        var loud: Float = 0
        for from in stride(from: start, to: max(start + 1, end - step * 5), by: step) {
            let part = sound[from..<min(end, from + step * 5)], power = part.reduce(Float(0)) { $0 + $1 * $1 } / Float(part.count)
            loud = max(loud, power.squareRoot())
        }
        guard loud > 0 else { return nil }
        let gain = min(loudness / loud, peakest / loudest)
        return kept.map { $0 * gain }
    }

    static func pack(_ sound: [Float], rate: Double = tapeRate) -> Data? {
        let here = URL.temporaryDirectory.appending(path: UUID().uuidString + ".m4a")
        defer { try? FileManager.default.removeItem(at: here) }
        do {
            guard let shape = AVAudioFormat(standardFormatWithSampleRate: rate, channels: 1), let page = AVAudioPCMBuffer(pcmFormat: shape, frameCapacity: AVAudioFrameCount(sound.count)) else { return nil }
            page.frameLength = page.frameCapacity
            sound.withUnsafeBufferPointer { page.floatChannelData![0].update(from: $0.baseAddress!, count: sound.count) }
            try { try AVAudioFile(forWriting: here, settings: [AVFormatIDKey: kAudioFormatMPEG4AAC, AVSampleRateKey: rate, AVNumberOfChannelsKey: 1, AVEncoderBitRateKey: 48000]).write(from: page) }()
            return try Data(contentsOf: here)
        } catch { return nil }
    }

    private static func read(_ file: URL, at rate: Double) -> [Float]? {
        guard let tape = try? AVAudioFile(forReading: file), tape.length > 0, let shape = AVAudioFormat(standardFormatWithSampleRate: rate, channels: 1), let whole = AVAudioPCMBuffer(pcmFormat: tape.processingFormat, frameCapacity: AVAudioFrameCount(tape.length)), (try? tape.read(into: whole)) != nil else { return nil }
        let room = AVAudioFrameCount(Double(whole.frameLength) * rate / tape.processingFormat.sampleRate) + 1024
        guard let change = AVAudioConverter(from: tape.processingFormat, to: shape), let out = AVAudioPCMBuffer(pcmFormat: shape, frameCapacity: room) else { return nil }
        var given = false
        change.convert(to: out, error: nil) { _, status in
            status.pointee = given ? .endOfStream : .haveData
            defer { given = true }
            return given ? nil : whole
        }
        return Array(UnsafeBufferPointer(start: out.floatChannelData![0], count: Int(out.frameLength)))
    }
}
