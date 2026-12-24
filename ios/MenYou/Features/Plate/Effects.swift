import Foundation

enum Effects {
    private static let rate = Gibberish.rate
    static let pop = mix(0.14) { tone(&$0, 320, 760, 0.1, 0.16, .sine) }
    static let swat = mix(0.2) { hiss(&$0, 0.12, 0.9, 1500); tone(&$0, 200, 60, 0.16, 0.3, .triangle) }
    static let click = mix(0.05) { hiss(&$0, 0.03, 0.5, 3200); tone(&$0, 1500, 900, 0.03, 0.1, .square) }

    static func cough(as who: String) -> Data {
        let low = GibberishVoice(of: who).pitch * 0.72
        return mix(0.3) {
            hiss(&$0, 0.2, 0.55, 900)
            tone(&$0, low * 1.5, low * 0.8, 0.2, 0.16, .saw)
            tone(&$0, 420, 900, 0.09, 0.12, .sine, after: 0.16)
        }
    }

    private enum Shape { case sine, triangle, saw, square }

    private static func mix(_ seconds: Double, _ add: (inout [Float]) -> Void) -> Data {
        var sound = [Float](repeating: 0, count: Int(seconds * rate))
        add(&sound)
        return Wave.file(sound, rate: rate)
    }

    private static func tone(_ sound: inout [Float], _ from: Double, _ to: Double, _ time: Double, _ loud: Double, _ shape: Shape, after: Double = 0) {
        var turn = 0.0
        for i in 0..<Int(time * rate) where Int(after * rate) + i < sound.count {
            let t = Double(i) / rate, at = t / time
            turn += from * pow(to / from, at) / rate
            let phase = turn - turn.rounded(.down), wave = switch shape {
            case .sine: sin(2 * .pi * phase)
            case .triangle: 4 * abs(phase - 0.5) - 1
            case .saw: 2 * phase - 1
            case .square: phase < 0.5 ? 1.0 : -1
            }
            sound[Int(after * rate) + i] += Float(wave * loud * min(1, t / 0.008) * pow(0.001, at))
        }
    }

    private static func hiss(_ sound: inout [Float], _ time: Double, _ loud: Double, _ pitch: Double) {
        let turn = 2 * .pi * pitch / rate, soft = sin(turn) / 1.6, count = Int(time * rate)
        var x1 = 0.0, x2 = 0.0, y1 = 0.0, y2 = 0.0
        for i in 0..<min(count, sound.count) {
            let fade = 1 - Double(i) / Double(count), x = Double.random(in: -1...1) * fade * fade
            let y = (soft * (x - x2) + 2 * cos(turn) * y1 - (1 - soft) * y2) / (1 + soft)
            (x2, x1, y2, y1) = (x1, x, y1, y)
            sound[i] += Float(y * loud)
        }
    }
}
