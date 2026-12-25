import SwiftUI

struct GiantName: View {
    private static let big = 56.0, smaller = 45.0, manyLetters = 24, leading = 0.84, tight = -0.058, most = 3, gap = String.looseGap
    private static var worked: [String: (lines: [String], size: Double)] = [:]
    let name: String
    let width: Double

    static func lineHeight(_ size: Double) -> Double { size * leading }

    static func height(of name: String, in width: Double) -> Double {
        let (lines, size) = lay(name.loose, in: width)
        return Double(lines.count) * lineHeight(size)
    }

    var body: some View {
        let (lines, size) = Self.lay(name.loose, in: width)
        VStack(alignment: .leading, spacing: 0) {
            ForEach(Array(lines.enumerated()), id: \.offset) { _, line in
                Text(line).font(Font(Archivo.giant(size))).tracking(size * Self.tight).lineLimit(1).fixedSize().frame(height: Self.lineHeight(size))
            }
        }
        .frame(width: width, alignment: .leading)
        .accessibilityElement().accessibilityLabel(name).accessibilityAddTraits(.isHeader)
    }

    private static func lay(_ name: String, in width: Double) -> (lines: [String], size: Double) {
        let key = "\(Int(width))\(name)"
        if let done = worked[key] { return done }
        let words = name.components(separatedBy: gap)
        var size = (name.count > manyLetters ? smaller : big) * min(1.12, width / 360)
        while true {
            let ink: [NSAttributedString.Key: Any] = [.font: Archivo.giant(size), .kern: size * tight]
            func wide(_ text: String) -> Double { (text as NSString).size(withAttributes: ink).width }
            func filled(_ room: Double) -> [String] {
                words.reduce(into: []) { lines, word in
                    if let last = lines.last, wide(last + gap + word) <= room { lines[lines.count - 1] = last + gap + word } else { lines.append(word) }
                }
            }
            let loose = filled(width)
            if size > 20, loose.count > most || loose.contains(where: { wide($0) > width }) {
                size *= 0.92
                continue
            }
            var even = loose, room = width - 6
            while room > 0 {
                let tighter = filled(room)
                guard tighter.count == loose.count, tighter.allSatisfy({ wide($0) <= room }) else { break }
                even = tighter
                room -= 6
            }
            worked[key] = (even, size)
            return (even, size)
        }
    }
}

struct BigTitle: View {
    let words: String
    @State private var width = 340.0

    var body: some View {
        GiantName(name: words, width: width).frame(minWidth: 0, maxWidth: .infinity, alignment: .leading)
            .onGeometryChange(for: Double.self) { $0.size.width } action: { width = $0 }
    }
}
