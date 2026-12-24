import AVFoundation

enum Ears {
    private static let line = DispatchQueue(label: "ears")

    private enum Mode { case quiet, heard, taping }
    nonisolated(unsafe) private static var mode = Mode.quiet

    static func warmUp() { line.async { listenAlong() } }

    static func playing(evenOnSilent: Bool) {
        line.sync {
            if mode != .taping { mode = evenOnSilent ? .heard : .quiet }
            listenAlong()
        }
    }

    static func recording() throws {
        try line.sync {
            try AVAudioSession.sharedInstance().setCategory(.playAndRecord, options: [.defaultToSpeaker])
            try AVAudioSession.sharedInstance().setActive(true)
            mode = .taping
        }
    }

    static func doneRecording() {
        line.async {
            try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
            mode = .quiet
            listenAlong()
        }
    }

    private static func listenAlong() {
        guard mode != .taping else { return }
        try? AVAudioSession.sharedInstance().setCategory(mode == .heard ? .playback : .ambient, options: .mixWithOthers)
        try? AVAudioSession.sharedInstance().setActive(true)
    }
}

@MainActor
final class Speaker {
    private var player: AVAudioPlayer?
    private var effect: AVAudioPlayer?

    func play(_ sound: Data) { player = start(try? AVAudioPlayer(data: sound), evenOnSilent: true) }

    func play(file: URL) throws -> Double {
        let ready = try AVAudioPlayer(contentsOf: file)
        player = start(ready, evenOnSilent: true)
        return ready.duration * 1000
    }

    func playOver(_ sound: Data) { effect = start(try? AVAudioPlayer(data: sound), evenOnSilent: player != nil) }

    func stop() {
        player?.stop()
        player = nil
    }

    private func start(_ player: AVAudioPlayer?, evenOnSilent: Bool) -> AVAudioPlayer? {
        Ears.playing(evenOnSilent: evenOnSilent)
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
        try Ears.recording()
        let recorder = try AVAudioRecorder(url: tape, settings: [AVFormatIDKey: kAudioFormatMPEG4AAC, AVSampleRateKey: 44100, AVNumberOfChannelsKey: 1, AVEncoderBitRateKey: 48000])
        recorder.isMeteringEnabled = true
        guard recorder.record() else {
            Ears.doneRecording()
            throw CocoaError(.fileWriteUnknown)
        }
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
        Ears.doneRecording()
        return try? Data(contentsOf: tape)
    }
}
