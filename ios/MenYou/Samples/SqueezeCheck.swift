#if DEBUG
import AVFoundation

@MainActor
enum SqueezeCheck {
    private static let limit = 5.0, tone = 220.0, rate = 44100.0

    static func result(for app: AppState) async -> String {
        var lines: [String] = []
        for seconds in [3, 5, 7.2, 10, 12] {
            let wave = (0..<Int(seconds * rate)).map { Float(sin(2 * .pi * tone * Double($0) / rate) * 0.4) }
            guard let tape = Syllable.pack(wave, rate: rate), let note = await Squeeze.fit(tape, levels: Array(repeating: 0.5, count: Int(seconds * 10)), limit: limit) else { return "SQUEEZE failed at \(seconds)" }
            let wanted = Squeeze.rate(for: seconds, limit: limit), pitch = pitch(of: note.sound), whole = wholeLength(of: note.sound)
            let good = abs(note.rate - wanted) < 0.05 && note.rate <= Squeeze.most && (seconds > limit ? whole <= limit : note.sound == tape) && abs(pitch / tone - note.rate) < 0.02 && abs(Double(note.levels.count) / 10 - min(seconds / note.rate, 6)) < 0.2
            lines.append("\(seconds)s \(good ? "good" : "BAD") rate \(short(note.rate)) length \(short(whole)) pitch \(Int(pitch))")
        }
        lines.append(await onePlayer(app))
        return "SQUEEZE " + lines.joined(separator: ", ")
    }

    private static func onePlayer(_ app: AppState) async -> String {
        guard let sound = SampleSpeech.standIn(seconds: 4) else { return "player BAD" }
        app.play(sound.0, as: "one", levels: sound.1)
        try? await Task.sleep(for: .milliseconds(400))
        let first = app.notes.isOn("one")
        app.play(sound.0, as: "two", levels: sound.1)
        try? await Task.sleep(for: .milliseconds(500))
        let second = app.notes.isOn("two") && !app.notes.isOn("one")
        app.notes.pause()
        app.notes.seek(to: 2.5, heard: true)
        let sought = app.notes.place(in: "two") == 2.5
        app.notes.play(app.mouth)
        try? await Task.sleep(for: .milliseconds(400))
        let went = (2.6...3.2).contains(app.notes.place(in: "two"))
        app.hush()
        let bit = NotePlayer.bit(of: Loudness.samples(in: sound.0), at: 1) != nil, quiet = !app.notes.isPlaying
        app.notes.forget()
        return "player \([first, second, sought, went, bit, quiet].allSatisfy { $0 } ? "good" : "BAD \([first, second, sought, went, bit, quiet])")"
    }

    private static func pitch(of sound: Data) -> Double {
        let heard = Loudness.samples(in: sound), middle = heard[(heard.count / 4)..<(heard.count * 3 / 4)]
        let turns = zip(middle, middle.dropFirst()).count { $0 < 0 && $1 >= 0 }
        return Double(turns) / (Double(middle.count) / Gibberish.rate)
    }

    private static func wholeLength(of sound: Data) -> Double {
        let here = URL.temporaryDirectory.appending(path: "check.m4a")
        defer { try? FileManager.default.removeItem(at: here) }
        try? sound.write(to: here)
        var file: AudioFileID?, packets = UInt64(0), size = UInt32(MemoryLayout<UInt64>.size)
        guard AudioFileOpenURL(here as CFURL, .readPermission, 0, &file) == noErr, let file else { return 99 }
        defer { AudioFileClose(file) }
        AudioFileGetProperty(file, kAudioFilePropertyAudioDataPacketCount, &size, &packets)
        return Double(packets) * 1024 / rate
    }

    private static func short(_ number: Double) -> String { number.formatted(.number.precision(.fractionLength(2))) }
}
#endif
