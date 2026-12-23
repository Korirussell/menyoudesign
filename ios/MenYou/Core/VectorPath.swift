import SwiftUI

struct VectorPath: Shape {
    let box: CGSize
    private let drawn: Path

    init(_ text: String, in box: CGSize) {
        self.box = box
        drawn = Self.read(text)
    }

    func path(in rect: CGRect) -> Path {
        drawn.applying(CGAffineTransform(translationX: rect.minX, y: rect.minY).scaledBy(x: rect.width / box.width, y: rect.height / box.height))
    }

    private static let steps: [Character: Int] = ["M": 2, "L": 2, "H": 1, "V": 1, "C": 6, "Q": 4, "T": 2, "Z": 0]

    private static func read(_ text: String) -> Path {
        var path = Path(), at = CGPoint.zero, start = CGPoint.zero, handle: CGPoint?
        for match in text.matches(of: /([A-Za-z])([^A-Za-z]*)/) {
            let letter = Character(String(match.1)), kind = Character(letter.uppercased()), relative = letter.isLowercase
            let numbers = String(match.2).matches(of: /-?(?:\d+\.?\d*|\.\d+)/).map { Double(String($0.0))! }
            guard let size = steps[kind] else { preconditionFailure("unsupported path step \(letter)") }
            if size == 0 { path.closeSubpath(); at = start; handle = nil; continue }
            for n in Swift.stride(from: 0, to: numbers.count, by: size) {
                let v = Array(numbers[n..<n + size]), from = relative ? at : .zero
                func point(_ i: Int) -> CGPoint { CGPoint(x: from.x + v[i], y: from.y + v[i + 1]) }
                var bend: CGPoint?
                switch kind {
                case "M" where n == 0: at = point(0); start = at; path.move(to: at)
                case "M", "L": at = point(0); path.addLine(to: at)
                case "H": at.x = from.x + v[0]; path.addLine(to: at)
                case "V": at.y = from.y + v[0]; path.addLine(to: at)
                case "C":
                    let one = point(0), two = point(2)
                    at = point(4)
                    path.addCurve(to: at, control1: one, control2: two)
                case "Q":
                    let turn = point(0)
                    at = point(2)
                    path.addQuadCurve(to: at, control: turn)
                    bend = turn
                default:
                    let turn = handle.map { CGPoint(x: 2 * at.x - $0.x, y: 2 * at.y - $0.y) } ?? at
                    at = point(0)
                    path.addQuadCurve(to: at, control: turn)
                    bend = turn
                }
                handle = bend
            }
        }
        return path
    }
}
