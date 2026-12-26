import AVFoundation
import QuartzCore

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
            try AVAudioSession.sharedInstance().setAllowHapticsAndSystemSoundsDuringRecording(true)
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
    private var heard = false

    func play(_ sound: Data) { player = start(try? AVAudioPlayer(data: sound), evenOnSilent: true) }

    func play(file: URL) throws -> Double {
        let ready = try AVAudioPlayer(contentsOf: file)
        player = start(ready, evenOnSilent: true)
        return ready.duration * 1000
    }

    func playOver(_ sound: Data) { effect = start(try? AVAudioPlayer(data: sound), evenOnSilent: player != nil) }

    func begin(_ sound: Speech.Sound, evenOnSilent: Bool) async -> Double? {
        stop()
        let ready = await Stand.start(evenOnSilent: evenOnSilent) {
            switch sound {
            case .made(let data): try? AVAudioPlayer(data: data)
            case .taped(let file): try? AVAudioPlayer(contentsOf: file)
            }
        }
        guard !Task.isCancelled else { ready.player?.stop(); return nil }
        (player, heard) = (ready.player, evenOnSilent)
        return ready.at
    }

    func effect(_ sound: @autoclosure @escaping @Sendable () -> Data) { effect(sound) }
    func effect(_ sound: @escaping @Sendable () -> Data) { Stand.toss(sound, evenOnSilent: player?.isPlaying == true && heard) }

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

private enum Stand {
    struct Ready: @unchecked Sendable { let player: AVAudioPlayer?, at: Double }
    private static let line = DispatchQueue(label: "sounds", qos: .userInitiated)
    nonisolated(unsafe) private static var tossed: [AVAudioPlayer] = []

    static func start(evenOnSilent: Bool, _ make: @escaping @Sendable () -> AVAudioPlayer?) async -> Ready {
        await withCheckedContinuation { done in
            line.async {
                Ears.playing(evenOnSilent: evenOnSilent)
                let player = make()
                player?.play()
                done.resume(returning: Ready(player: player, at: CACurrentMediaTime()))
            }
        }
    }

    static func toss(_ sound: @escaping @Sendable () -> Data, evenOnSilent: Bool) {
        line.async {
            Ears.playing(evenOnSilent: evenOnSilent)
            tossed.removeAll { !$0.isPlaying }
            guard let player = try? AVAudioPlayer(data: sound()) else { return }
            tossed.append(player)
            player.play()
        }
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
