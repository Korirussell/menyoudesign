import Foundation

struct Beat {
    let at, length, loud: Double
    var shout = false, hop = false
}

struct GibberishVoice {
    var who: String
    let pitch, stepMs, throat: Double
    let seed: UInt32

    static func count(_ id: String) -> UInt32 { id.utf16.reduce(7) { $0 &* 31 &+ UInt32($1) } }

    init(of id: String) {
        let n = Gibberish.hash(id)
        who = id
        pitch = 120 + Double(n % 1009) / 1008 * 160
        stepMs = 125 - Double(2 + (n >> 10) % 4) * 9
        throat = 0.86 + Double((n >> 14) % 101) / 100 * 0.28
        seed = n % 97
    }
}

enum Gibberish {
    static let rate = 24000.0
    private static let sounds: [(noisy: Bool, vowel: Character)] = [(false, "a"), (true, "i"), (false, "o"), (true, "e"), (false, "u"), (true, "a"), (true, "i"), (true, "o")]
    private static let formants: [Character: (Double, Double)] = ["a": (800, 1250), "i": (300, 2250), "o": (480, 880), "e": (470, 1900), "u": (340, 820)]
    private static let rise = [1.42, 1.24, 1.1]
    private static let ownSpread = 0.05, houseSpread = 0.022
    nonisolated(unsafe) private static var kits: [String: [[Float]]] = [:]
    nonisolated(unsafe) private static var own: [String: [[Float]]] = [:]
    nonisolated(unsafe) private static var squeaks: [String: Double] = [:]
    private static let shelf = NSLock()

    private struct Note {
        let at, length, pitch, bend, gain, loud: Double
        let chunk: String
        let shout, hop: Bool
    }

    static func hash(_ text: String) -> UInt32 { text.utf16.reduce(2166136261) { ($0 ^ UInt32($1)) &* 16777619 } }

    static func speak(_ words: String, as voice: GibberishVoice) -> (sound: Data, beats: [Beat], ms: Double) {
        let squeak = speed(of: voice.who) / Squeak.usualSpeed, step = voice.stepMs / squeak.squareRoot(), tail = min(1, pow(squeak, 0.12))
        let (notes, ms) = score(words, step: step), own = own(of: voice.who), kit = own ?? kit(for: voice)
        var mix = [Float](repeating: 0, count: Int((ms + 400) / 1000 * rate))
        for note in notes {
            let h = hash(note.chunk), sound = kit[Int(h % UInt32(kit.count))], speed = (1 + (Double((h >> 4) % 9) - 4) * (own == nil ? houseSpread : ownSpread)) * note.pitch * squeak
            if own == nil {
                add(sound, to: &mix, at: note.at / 1000, speed: note.length > step ? speed * 0.6 : speed, longest: note.length * 1.15 * tail / 1000, gain: 0.6 * note.gain, bend: note.bend)
            } else {
                add(sound, to: &mix, at: note.at / 1000, speed: speed * Squeak.usualSpeed, longest: note.length * 1.3 * tail / 1000, gain: 0.6 * note.gain, bend: note.bend)
            }
        }
        return (Wave.file(mix, rate: rate), notes.map { Beat(at: $0.at, length: $0.length, loud: $0.loud, shout: $0.shout, hop: $0.hop) }, ms)
    }

    static func poke(_ voice: GibberishVoice) -> Data {
        var mix = [Float](repeating: 0, count: Int(0.3 * rate))
        let own = own(of: voice.who), speed = speed(of: voice.who)
        add((own ?? kit(for: voice)).randomElement()!, to: &mix, at: 0, speed: 1.15 * (own == nil ? speed / Squeak.usualSpeed : speed), longest: own == nil ? 0.2 : 0.28, gain: 0.7, bend: 1.3)
        return Wave.file(mix, rate: rate)
    }

    static func alone(_ sound: [Float], as who: String) -> (sound: Data, beats: [Beat], ms: Double) {
        let speed = speed(of: who), ms = Double(sound.count) / rate / speed * 1000
        var mix = [Float](repeating: 0, count: Int((ms + 100) / 1000 * rate))
        add(sound, to: &mix, at: 0, speed: speed, longest: ms / 1000, gain: 0.7, bend: 1)
        return (Wave.file(mix, rate: rate), [Beat(at: 0, length: ms, loud: 0.8)], ms)
    }

    static func learn(_ sounds: [[Float]]?, of who: String) { shelf.withLock { own[who] = sounds } }
    static func tune(_ squeak: Double?, of who: String) { shelf.withLock { squeaks[who] = squeak } }
    private static func speed(of who: String) -> Double { Squeak.speed(shelf.withLock { squeaks[who] } ?? Squeak.usual) }
    private static func own(of who: String) -> [[Float]]? { shelf.withLock { own[who] } }

    static func crunch() -> Data {
        let cracks = (0..<9).map { (at: Double($0) * 0.024 + .random(in: 0...0.012), loud: Double.random(in: 0.4...1)) }
        let sound = (0..<Int(rate * 0.3)).map { i in
            let t = Double(i) / rate
            return Float(0.5 * cracks.reduce(0) { t < $1.at ? $0 : $0 + .random(in: -1...1) * $1.loud * exp(-(t - $1.at) * 160) })
        }
        return Wave.file(sound, rate: rate)
    }

    private static func add(_ clip: [Float], to mix: inout [Float], at start: Double, speed: Double, longest: Double, gain: Double, bend: Double) {
        let length = min(Double(clip.count) / rate / speed, longest), first = Int(start * rate)
        var place = 0.0
        for i in 0..<Int(length * rate) {
            let t = Double(i) / rate, whole = Int(place)
            guard whole + 1 < clip.count, first + i < mix.count else { return }
            let part = Float(place - Double(whole)), fade = min(1, (length - t) / (length * 0.3))
            mix[first + i] += (clip[whole] * (1 - part) + clip[whole + 1] * part) * Float(gain * fade)
            place += speed * (1 + (bend - 1) * t / longest)
        }
    }

    private static func kit(for voice: GibberishVoice) -> [[Float]] {
        if let made = shelf.withLock({ kits[voice.who] }) { return made }
        let made = sounds.enumerated().map { i, sound in synth(sound, pitch: voice.pitch, wobble: voice.throat * (1 + (Double((Int(voice.seed) + i * 7) % 9) - 4) * 0.015)) }
        shelf.withLock { kits[voice.who] = made }
        return made
    }

    private static func synth(_ sound: (noisy: Bool, vowel: Character), pitch: Double, wobble: Double) -> [Float] {
        let length = 0.16, onset = 0.022, low = formants[sound.vowel]!.0 * wobble, high = formants[sound.vowel]!.1 * wobble
        let tones = (1...Int(4200 / pitch)).map { k in
            let f = Double(k) * pitch
            return (f: f, loud: exp(-pow((f - low) / 160, 2)) + 0.7 * exp(-pow((f - high) / 220, 2)) + 0.08 / Double(k))
        }
        let wave = (0..<Int(rate * length)).map { i in
            let t = Double(i) / rate, sway = 1 + 0.01 * sin(t * 30)
            var level = 0.0
            if t > onset * (sound.noisy ? 1 : 0.4) { for tone in tones { level += tone.loud * sin(2 * .pi * tone.f * t * sway) } }
            if sound.noisy, t < onset { level += .random(in: -1...1) * 0.9 * (1 - t / onset) }
            return level * min(1, t / 0.012) * min(1, (length - t) / 0.06)
        }
        let peak = wave.reduce(0) { max($0, abs($1)) }
        return wave.map { Float($0 / peak * 0.5) }
    }

    private static let marks: [Character: String] = [".": ".", ",": ",", "!": "!", "?": "?", "…": "…", "،": ",", "、": ",", "，": ",", "。": ".", "।": ".", "！": "!", "؟": "?", "？": "?"]

    private static func isEmoji(_ letter: Character) -> Bool {
        letter.unicodeScalars.contains { $0.properties.isEmojiPresentation || $0.properties.isEmoji && letter.unicodeScalars.count > 1 }
    }

    private static func phrases(_ text: String) -> [(words: [String], mark: String)] {
        var phrases: [(words: [String], mark: String)] = [], words: [String] = [], word = "", mark = ""
        func endWord() { if !word.isEmpty { words.append(word); word = "" } }
        func endPhrase() {
            if !mark.isEmpty { phrases.append((words, mark)); words = []; mark = "" }
        }
        for letter in text {
            if let found = marks[letter] { endWord(); mark += found; continue }
            endPhrase()
            if letter.isLetter || letter.isNumber || "'’".contains(letter) { word.append(letter); continue }
            endWord()
            if isEmoji(letter) { words.append(String(letter)) }
        }
        endWord()
        endPhrase()
        return words.isEmpty ? phrases : phrases + [(words, "")]
    }

    private static func score(_ text: String, step: Double) -> ([Note], Double) {
        var notes: [Note] = [], t = 0.0
        for (words, mark) in phrases(text) {
            let asks = mark.contains("?"), bounces = mark.contains("!"), drags = mark.contains("..") || mark.contains("…")
            var left = words.reduce(0) { $0 + ($1.count + 1) / 2 }, n = 0
            for (w, word) in words.enumerated() {
                let shout = word == word.uppercased() && word.count(where: \.isUppercase) > 1, drag = drags && w >= words.count - 2
                let length = step * (shout ? 0.72 : 1) * (drag ? 2.3 : 1), letters = Array(word.lowercased())
                for i in Swift.stride(from: 0, to: letters.count, by: 2) {
                    left -= 1
                    var pitch = shout ? 1.12 : 1.0
                    if asks, left < 3 { pitch *= rise[left] }
                    if bounces { pitch *= n % 2 == 1 ? 0.92 : 1.26 }
                    if drag { pitch *= 0.88 }
                    notes.append(Note(at: t, length: length, pitch: pitch, bend: drag ? 0.72 : asks && left == 0 ? 1.25 : 1, gain: shout ? 1.7 : drag ? 0.8 : 1, loud: shout ? 1 : drag ? 0.3 : bounces ? 0.65 : 0.45, chunk: String(letters[i..<min(i + 2, letters.count)]), shout: shout, hop: bounces && n % 2 == 0))
                    t += length
                    n += 1
                }
                t += step * 0.45
            }
            t += step * (drags ? 4 : mark == "," ? 1.5 : mark.isEmpty ? 0 : 2.5)
        }
        return (notes, t + 50)
    }
}

enum Wave {
    static func file(_ sound: [Float], rate: Double) -> Data {
        var file = Data()
        func put<N: FixedWidthInteger>(_ n: N) { withUnsafeBytes(of: n.littleEndian) { file.append(contentsOf: $0) } }
        let size = UInt32(sound.count * 2)
        file += Data("RIFF".utf8); put(36 + size); file += Data("WAVEfmt ".utf8)
        put(UInt32(16)); put(UInt16(1)); put(UInt16(1)); put(UInt32(rate)); put(UInt32(rate) * 2); put(UInt16(2)); put(UInt16(16))
        file += Data("data".utf8); put(size)
        for level in sound { put(Int16(max(-1, min(1, level)) * 32767)) }
        return file
    }
}
