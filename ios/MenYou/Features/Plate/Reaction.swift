import SwiftUI

enum Reaction: CaseIterable {
    case steam, hat, smoke, kiss
    static let lasts = 1700.0

    private var trigger: Regex<Substring> {
        switch self {
        case .steam: /\b(?:spicy|spice|chili)\b/
        case .hat: /\b10\/10\b|\bten out of ten\b/
        case .smoke: /\b(?:burnt|burned)\b/
        case .kiss: /\bchef'?s kiss\b/
        }
    }

    static func found(in words: String) -> [(reaction: Reaction, at: Double)] {
        let text = words.lowercased().replacing("’", with: "'")
        return allCases.compactMap { reaction in
            text.firstMatch(of: reaction.trigger).map { (reaction, Double(text.distance(from: text.startIndex, to: $0.range.lowerBound)) / Double(text.count)) }
        }
    }

    private struct Piece { let shape: VectorPath, fill: Color?, late: Double, from, to: CGPoint }
    private static let box = CGSize(width: 100, height: 60), grey = Color(hex: 0x5A5A5A), rosy = Color(hex: 0xE8837A)
    private static let puffs = [("M22 34q-8-1-7-8 1-6 8-5 3-7 9-3 6 4 1 10 0 7-11 6z", -1.0), ("M78 34q8-1 7-8-1-6-8-5-3-7-9-3-6 4-1 10 0 7 11 6z", 1.0)].map { (VectorPath($0.0, in: box), $0.1) }
    private static let wisps = ["M34 50q-8-8 0-16t0-16", "M50 46q-8-8 0-16t0-16", "M66 50q-8-8 0-16t0-16"].map { VectorPath($0, in: box) }
    private static let hearts = [(20, 46), (50, 40), (80, 46)].map { VectorPath("M\($0.0) \($0.1)c-9-6-11-11-7-14 3-2 6 0 7 3 1-3 4-5 7-3 4 3 2 8-7 14z", in: box) }

    private var frame: CGRect {
        switch self {
        case .steam, .hat: CGRect(x: -24, y: -4, width: 112, height: 67)
        case .smoke: CGRect(x: 2, y: -58, width: 60, height: 36)
        case .kiss: CGRect(x: -3, y: -48, width: 70, height: 42)
        }
    }

    private var every: Double { self == .steam ? 0.55 : 0.85 }

    private var pieces: [Piece] {
        switch self {
        case .hat: []
        case .steam: (0..<4).map { i in Piece(shape: Self.puffs[i % 2].0, fill: .white, late: i > 1 ? 0.27 : 0, from: CGPoint(x: Self.puffs[i % 2].1 * -8, y: 2), to: CGPoint(x: Self.puffs[i % 2].1 * 16, y: -14)) }
        case .smoke: Self.wisps.enumerated().map { Piece(shape: $1, fill: nil, late: $0 == 1 ? 0.35 : 0, from: CGPoint(x: 0, y: 6), to: CGPoint(x: 0, y: -9)) }
        case .kiss: Self.hearts.enumerated().map { Piece(shape: $1, fill: Self.rosy, late: Double($0) * 0.25, from: CGPoint(x: 0, y: 6), to: CGPoint(x: 0, y: -9)) }
        }
    }

    func drawn() -> CALayer {
        let cloud = StillLayer()
        cloud.frame = frame
        for piece in pieces {
            let puff = CAShapeLayer(), rise = CABasicAnimation(keyPath: "position"), fade = CAKeyframeAnimation(keyPath: "opacity"), both = CAAnimationGroup()
            puff.path = piece.shape.path(in: cloud.bounds).cgPath
            puff.fillColor = piece.fill.map { UIColor($0).cgColor }
            puff.strokeColor = UIColor(piece.fill == nil ? Self.grey : .pen).cgColor
            puff.lineWidth = piece.fill == nil ? 2 : 1.6
            puff.lineCap = .round
            puff.lineJoin = .round
            puff.opacity = 0
            rise.fromValue = piece.from
            rise.toValue = piece.to
            fade.values = [0, 1, 1, 0]
            fade.keyTimes = [0, 0.2, 0.6, 1]
            both.animations = [rise, fade]
            both.duration = every
            both.repeatCount = .infinity
            both.beginTime = CACurrentMediaTime() + piece.late
            puff.add(both, forKey: "rise")
            cloud.addSublayer(puff)
        }
        return cloud
    }
}
