#if DEBUG
import Foundation

enum SampleVoices {
    private static let house: UInt32 = 3, lasts = 0.34
    private static let vowels: [String: (first: Double, second: Double)] = ["ba": (760, 1220), "ki": (310, 2300), "mo": (470, 860), "wee": (300, 2350), "nom": (520, 900), "yah": (780, 1300), "boo": (330, 780), "pip": (380, 2050)]

    static func paths(of who: String) -> [String: String]? {
        guard who != "me", Gibberish.hash("voice" + who) % house != 0 else { return nil }
        return Dictionary(uniqueKeysWithValues: Syllable.names.map { ($0, "sounds/sample-\(who)-\($0).m4a") })
    }

    static func file(_ link: String) -> Data? {
        let parts = link.split(separator: ".")[0].split(separator: "-")
        guard link.hasPrefix("sounds/sample-"), parts.count == 3 else { return nil }
        return Syllable.pack(voice(String(parts[2]), of: String(parts[1])), rate: Gibberish.rate)
    }

    static func sound(_ name: String) -> Teaching.Sound? {
        Syllable.pack(voice(name, of: "somebody"), rate: Gibberish.rate).flatMap(Syllable.clean).map { Teaching.Sound(clip: $0.clip, file: $0.file) }
    }

    private static func voice(_ name: String, of who: String) -> [Float] {
        let n = Gibberish.hash("voice" + who), pitch = 85 + Double(n % 101) * 1.5, throat = 0.84 + Double((n >> 8) % 51) / 160, breath = Double((n >> 14) % 5) * 0.05, rasp = Double((n >> 18) % 4) * 0.16, slide = 0.8 + Double((n >> 22) % 5) * 0.12
        let shape = vowels[name]!, hum = ["mo", "nom"].contains(name), hiss = name == "ki"
        return (0..<Int(Gibberish.rate * lasts)).map { i in
            let t = Double(i) / Gibberish.rate, open = min(1, t / 0.05), first = (250 + (shape.first - 250) * open) * throat, second = (900 + (shape.second - 900) * open) * throat
            let turn = pitch * (t * slide + t * t * (1 - slide) / lasts / 2 * 2)
            var level = 0.0
            for k in 1...Int(4000 / pitch) {
                let f = Double(k) * pitch, nasal = hum && t < 0.08 ? exp(-pow((f - 260) / 140, 2)) : 0
                level += (exp(-pow((f - first) / 130, 2)) + 0.6 * exp(-pow((f - second) / 200, 2)) + nasal + 0.05 / Double(k)) * sin(2 * .pi * Double(k) * turn) * (1 + rasp * sin(2 * .pi * pitch / 2 * t))
            }
            level += .random(in: -1...1) * (hiss && t < 0.04 ? 1.4 : breath)
            return Float(level * min(1, t / 0.008) * min(1, (lasts - t) / 0.09) * 0.2)
        }
    }
}
#endif
