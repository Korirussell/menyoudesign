import AVFoundation

struct Speech {
    private static let soundBars = 9, mostlyShut = 0.72, quietest = 0.35
    let sound: Sound
    let ms: Double
    let words: [String]
    let reactions: [(reaction: Reaction, at: Double)]
    let beats: [Beat]
    private let starts: [Double]

    enum Sound { case made(Data), taped(URL) }

    static func typed(_ words: String, as who: String) async -> Speech {
        await Task.detached(priority: .userInitiated) {
            let made = Gibberish.speak(words, as: GibberishVoice(of: who)), spoken = Self.split(words)
            var counted = 0
            let starts = spoken.map { word in
                defer { counted += Self.beats(in: word) }
                return made.beats.isEmpty ? 0 : made.beats[min(counted, made.beats.count - 1)].at
            }
            return Speech(sound: .made(made.sound), ms: made.ms, words: spoken, reactions: Self.reactions(words, ms: made.ms), beats: made.beats, starts: starts)
        }.value
    }

    static func taped(_ file: URL, words: String?, levels: [Double]) throws -> Speech {
        let ms = try AVAudioPlayer(contentsOf: file).duration * 1000, step = Mouth.levelMs
        let beats = levels.enumerated().map { Beat(at: Double($0.offset) * step, length: step * 1.4, loud: $0.element > Mouth.quiet ? $0.element : 0) }
        let spoken = words.map(split) ?? Array(repeating: "•", count: soundBars), letters = Double(max(1, spoken.reduce(0) { $0 + $1.count }))
        let talk = beats.filter { $0.loud > 0 }
        var gone = 0.0
        let starts = spoken.map { word in
            defer { gone += Double(word.count) }
            return talk.isEmpty ? ms * gone / letters : talk[min(talk.count - 1, Int(gone / letters * Double(talk.count)))].at
        }
        return Speech(sound: .taped(file), ms: ms, words: spoken, reactions: Self.reactions(words ?? "", ms: ms), beats: beats, starts: starts)
    }

    private static func reactions(_ words: String, ms: Double) -> [(reaction: Reaction, at: Double)] { Reaction.found(in: words).map { ($0.reaction, $0.at * ms) } }

    func said(by ms: Double) -> Int { starts.count { $0 <= ms } }

    func loud(at ms: Double) -> Double {
        guard let beat = beats.last(where: { $0.at <= ms }), beat.loud > 0, (ms - beat.at) / beat.length < Self.mostlyShut else { return 0 }
        return max(Self.quietest, beat.loud)
    }

    private static func split(_ words: String) -> [String] { words.split(whereSeparator: \.isWhitespace).map(String.init) }

    private static func beats(in word: String) -> Int {
        word.split { !$0.isLetter && !$0.isNumber && !"'’".contains($0) }.reduce(0) { $0 + ($1.count + 1) / 2 }
    }
}
