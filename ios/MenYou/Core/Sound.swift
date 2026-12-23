import AVFoundation

@MainActor
final class Speaker {
    private var player: AVAudioPlayer?
    private var effect: AVAudioPlayer?

    func play(_ sound: Data) { player = start(try? AVAudioPlayer(data: sound)) }

    func play(file: URL) throws -> Double {
        let ready = try AVAudioPlayer(contentsOf: file)
        player = start(ready)
        return ready.duration * 1000
    }

    func playOver(_ sound: Data) { effect = start(try? AVAudioPlayer(data: sound)) }

    func stop() {
        player?.stop()
        player = nil
    }

    private func start(_ player: AVAudioPlayer?) -> AVAudioPlayer? {
        try? AVAudioSession.sharedInstance().setCategory(.playback)
        try? AVAudioSession.sharedInstance().setActive(true)
        player?.play()
        return player
    }
}

@MainActor
final class Recorder {
    private var taping: AVAudioRecorder?
    private let tape = URL.temporaryDirectory.appending(path: "review.m4a")

    var allowed: Bool { AVAudioApplication.shared.recordPermission == .granted }
    func askToListen() async -> Bool { await AVAudioApplication.requestRecordPermission() }

    func start() throws {
        try AVAudioSession.sharedInstance().setCategory(.playAndRecord, options: [.defaultToSpeaker])
        try AVAudioSession.sharedInstance().setActive(true)
        let recorder = try AVAudioRecorder(url: tape, settings: [AVFormatIDKey: kAudioFormatMPEG4AAC, AVSampleRateKey: 44100, AVNumberOfChannelsKey: 1, AVEncoderBitRateKey: 48000])
        recorder.isMeteringEnabled = true
        guard recorder.record() else { throw CocoaError(.fileWriteUnknown) }
        taping = recorder
    }

    var level: Double {
        guard let taping else { return 0 }
        taping.updateMeters()
        return min(1, pow(10, Double(taping.averagePower(forChannel: 0)) / 20) * 5)
    }

    func stop() -> Data? {
        guard let taping else { return nil }
        taping.stop()
        self.taping = nil
        try? AVAudioSession.sharedInstance().setCategory(.playback)
        return try? Data(contentsOf: tape)
    }
}
