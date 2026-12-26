import UIKit

@MainActor
final class GivenBack {
    struct Piece { let picture: CGImage, place: CGRect }
    private struct Thrown { let layer: CALayer; let place: CGRect; let bow, turn: Double; var from: CGPoint?, age: Double }
    private static let flies = 0.34, apart = 0.05, smallest = 0.3, rim = 141.0
    let layer = StillLayer()
    private let middle: CGPoint
    private var thrown: [String: [Thrown]] = [:]

    init(middle: CGPoint) { self.middle = middle }

    static func reach(of size: CGSize) -> Double { hypot(size.width, size.height) / 2 }

    static func inside(_ spot: CGPoint, reach: Double, landing: CGPoint, middle: CGPoint) -> CGPoint {
        let room = max(rim - reach, hypot(landing.x - middle.x, landing.y - middle.y)), far = hypot(spot.x - middle.x, spot.y - middle.y)
        return far <= room ? spot : CGPoint(x: middle.x + (spot.x - middle.x) / far * room, y: middle.y + (spot.y - middle.y) / far * room)
    }

    func give(_ pieces: [Piece], by who: String) {
        thrown[who, default: []] += pieces.enumerated().map { i, piece in
            let one = StillLayer()
            one.contents = piece.picture
            one.bounds.size = piece.place.size
            one.isHidden = true
            layer.addSublayer(one)
            return Thrown(layer: one, place: piece.place, bow: .random(in: 26...44), turn: .random(in: -1.4...1.4), from: nil, age: -Double(i) * Self.apart)
        }
    }

    func sweep() {
        for one in thrown.values.joined() { one.layer.removeFromSuperlayer() }
        thrown = [:]
    }

    func tick(_ dt: Double, lips: (String) -> CGPoint?, landed: (String) -> Void) {
        for (who, pieces) in thrown {
            let moved = pieces.map { move($0, dt, lips(who)) }
            thrown[who] = moved
            guard moved.allSatisfy({ $0.age >= Self.flies }) else { continue }
            landed(who)
            for one in moved { one.layer.removeFromSuperlayer() }
            thrown[who] = nil
        }
    }

    private func move(_ piece: Thrown, _ dt: Double, _ lips: CGPoint?) -> Thrown {
        var piece = piece
        piece.age += dt
        guard piece.age >= 0 else { return piece }
        let t = min(1, piece.age / Self.flies), size = Self.smallest + (1 - Self.smallest) * t, to = CGPoint(x: piece.place.midX, y: piece.place.midY), from = piece.from ?? lips ?? to
        piece.from = from
        let spot = CGPoint(x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t * t - sin(t * .pi) * piece.bow)
        piece.layer.position = Self.inside(spot, reach: Self.reach(of: piece.place.size) * size, landing: to, middle: middle)
        piece.layer.setAffineTransform(CGAffineTransform(rotationAngle: piece.turn * (1 - t)).scaledBy(x: size, y: size))
        piece.layer.isHidden = false
        #if DEBUG
        ThrowTally.shared.saw(piece.layer.position, size: CGSize(width: piece.place.width * size, height: piece.place.height * size), landing: to, middle: middle)
        #endif
        return piece
    }
}
