import SwiftUI

struct Heart: View {
    enum Cut: Int { case none, chomped, nibbled, gnawed, devoured }
    static let full = 14.0, box = CGSize(width: 48, height: 48)
    private static let line = 3.4, waves = 1.2, tilt = 1.6
    private static let whole = VectorPath("M24 44C10 34.5 3.5 26 3.5 17.5C3.5 10.5 8.5 6 14.5 6C18.8 6 22.2 8.2 24 11.8C25.8 8.2 29.2 6 33.5 6C39.5 6 44.5 10.5 44.5 17.5C44.5 26 38 34.5 24 44Z", in: box)
    private static let chews = [chew(42, 8, 9), chew(44, 24, 8, out: -5), chew(32, 14, 7.5, out: -50)]
    private static let shapes = [[], [chew(43.5, 11, 8.5)], Array(chews.prefix(1)), Array(chews.prefix(2)), chews].map(bitten)

    var isDrink = false
    var isEaten = false
    var isOutlined = false
    var cut = Cut.none
    var level = full
    var slosh = 0.0
    var time = 0.0

    var body: some View {
        GeometryReader { space in
            let u = space.size.width / Self.box.width, color = isEaten ? Color.tomato : .ink
            if isDrink {
                ZStack {
                    Self.whole.fill(Color.paper)
                    Liquid(level: level, slosh: slosh, time: time).fill(color).clipShape(Self.whole)
                    Self.whole.stroke(color, style: StrokeStyle(lineWidth: Self.line * u, lineJoin: .round))
                }
            } else if isOutlined {
                Self.whole.stroke(color, style: StrokeStyle(lineWidth: Self.line * u, lineJoin: .round))
            } else {
                Self.shapes[cut.rawValue].applying(CGAffineTransform(scaleX: u, y: u)).fill(color)
            }
        }
        .aspectRatio(1, contentMode: .fit)
    }

    private static func bitten(_ chews: [Path]) -> Path {
        let left = chews.reduce(whole.path(in: CGRect(origin: .zero, size: box))) { $0.subtracting($1) }
        return left.cgPath.componentsSeparated().max { $0.boundingBox.width < $1.boundingBox.width }.map { Path($0) } ?? left
    }

    private static func chew(_ x: Double, _ y: Double, _ q: Double, out: Double = -40) -> Path {
        func circle(_ far: Double, _ turn: Double, _ r: Double) -> Path {
            let a = (out + turn) * .pi / 180
            return Path(ellipseIn: CGRect(x: x + cos(a) * far - r, y: y + sin(a) * far - r, width: r * 2, height: r * 2))
        }
        return [120, 175, 230].map { circle(q, $0, q * 0.66) }.reduce(circle(0, 0, q).union(circle(q + 3, 0, q + 3.5))) { $0.union($1) }
    }

    private struct Liquid: Shape {
        let level, slosh, time: Double

        func path(in rect: CGRect) -> Path {
            let u = rect.width / Heart.box.width
            return Path { path in
                path.move(to: CGPoint(x: 0, y: rect.height))
                for x in stride(from: 0.0, through: Heart.box.width, by: 2) {
                    let ripple = sin(x / Heart.box.width * 2 * .pi * Heart.waves + time * 2.4) * 0.9 * min(1, abs(time)), sway = (x / Heart.box.width - 0.5) * 2 * slosh * Heart.tilt
                    path.addLine(to: CGPoint(x: x * u, y: (level + ripple + sway) * u))
                }
                path.addLine(to: CGPoint(x: rect.width, y: rect.height))
                path.closeSubpath()
            }
        }
    }
}

extension Heart {
    static func of(_ dish: Dish, taken: BiteSize?) -> Heart {
        guard let taken else { return Heart(isDrink: dish.isDrink) }
        return Heart(isDrink: dish.isDrink, isEaten: true, cut: taken == .devour ? .devoured : .chomped, level: taken.leaves)
    }
}

extension BiteSize {
    var leaves: Double {
        switch self {
        case .chomp: 31.5
        case .devour: 38
        }
    }
}
