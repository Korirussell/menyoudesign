import AVFoundation

struct VoiceNote {
    let original, sound: Data
    let levels: [Double]
    let ms, talkedMs, rate: Double
    var isSqueezed: Bool { rate > 1.03 }
}

enum Squeeze {
    static let most = 2.0
    private static let tapeRate = 44100.0, wrapping = 0.08, page: AVAudioFrameCount = 4096
    private static let shape: [String: Any] = [AVFormatIDKey: kAudioFormatMPEG4AAC, AVSampleRateKey: tapeRate, AVNumberOfChannelsKey: 1, AVEncoderBitRateKey: 48000]

    static func rate(for seconds: Double, limit: Double) -> Double { seconds <= limit ? 1 : min(most, seconds / limit) }

    static func fit(_ tape: Data, levels: [Double], limit: Double) async -> VoiceNote? {
        await Task.detached(priority: .userInitiated) { try? squeeze(tape, levels: levels, limit: limit) }.value
    }

    static func squeeze(_ tape: Data, levels: [Double], limit: Double) throws -> VoiceNote {
        let here = URL.temporaryDirectory.appending(path: UUID().uuidString + ".m4a"), there = URL.temporaryDirectory.appending(path: UUID().uuidString + ".m4a")
        defer { for file in [here, there] { try? FileManager.default.removeItem(at: file) } }
        try tape.write(to: here)
        let talked = try AVAudioPlayer(contentsOf: here).duration
        guard talked > limit else { return VoiceNote(original: tape, sound: tape, levels: levels, ms: talked * 1000, talkedMs: talked * 1000, rate: 1) }
        let rate = min(most, talked / (limit - wrapping))
        try render(here, at: rate, to: there, within: limit - wrapping)
        let length = try AVAudioPlayer(contentsOf: there).duration
        return VoiceNote(original: tape, sound: try Data(contentsOf: there), levels: speed(levels, by: rate), ms: length * 1000, talkedMs: talked * 1000, rate: rate)
    }

    static func speed(_ levels: [Double], by rate: Double) -> [Double] {
        (0..<Int((Double(levels.count) / rate).rounded(.up))).map { i in
            let from = min(levels.count - 1, Int(Double(i) * rate)), to = min(levels.count, max(from + 1, Int(Double(i + 1) * rate)))
            return levels[from..<to].max() ?? 0
        }
    }

    private static func render(_ from: URL, at rate: Double, to: URL, within limit: Double) throws {
        let tape = try AVAudioFile(forReading: from), engine = AVAudioEngine(), player = AVAudioPlayerNode(), speed = AVAudioUnitVarispeed()
        speed.rate = Float(rate)
        engine.attach(player)
        engine.attach(speed)
        engine.connect(player, to: speed, format: tape.processingFormat)
        engine.connect(speed, to: engine.mainMixerNode, format: tape.processingFormat)
        guard let sound = AVAudioFormat(standardFormatWithSampleRate: tapeRate, channels: 1) else { throw CocoaError(.fileWriteUnknown) }
        try engine.enableManualRenderingMode(.offline, format: sound, maximumFrameCount: page)
        try engine.start()
        defer { engine.stop() }
        player.scheduleFile(tape, at: nil)
        player.play()
        let seconds = Double(tape.length) / tape.processingFormat.sampleRate, frames = AVAudioFramePosition(min(limit, seconds / rate) * tapeRate)
        let made = try AVAudioFile(forWriting: to, settings: shape)
        guard let sheet = AVAudioPCMBuffer(pcmFormat: engine.manualRenderingFormat, frameCapacity: page) else { throw CocoaError(.fileWriteUnknown) }
        while engine.manualRenderingSampleTime < frames {
            guard try engine.renderOffline(min(page, AVAudioFrameCount(frames - engine.manualRenderingSampleTime)), to: sheet) == .success else { throw CocoaError(.fileWriteUnknown) }
            try made.write(from: sheet)
        }
    }
}
