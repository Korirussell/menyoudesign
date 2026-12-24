import SwiftUI

enum MessKind: Int, CaseIterable { case teeth, crumbs, ring, fingers, splat, oil, fork }

extension Feed {
    func mess(of who: String) -> MessKind {
        var taken: [String: Int] = [:]
        let kinds = MessKind.allCases.count
        for member in members {
            let first = Int(Gibberish.hash(member.id) % UInt32(kinds))
            taken[member.id] = (0..<kinds).map { (first + $0) % kinds }.first { !taken.values.contains($0) } ?? first
        }
        return MessKind(rawValue: taken[who] ?? 0) ?? .crumbs
    }
}

final class Dice {
    private var n: UInt32
    init(_ seed: String) { n = Gibberish.hash(seed) }

    func callAsFunction(_ from: Double, _ to: Double) -> Double {
        n = (n ^ n >> 15) &* (n | 1)
        n ^= n &+ (n ^ n >> 7) &* (n | 61)
        return from + Double(n ^ n >> 14) / 4294967296 * (to - from)
    }
}

struct Stain: Identifiable, Hashable {
    private static let places = [(338.0, 520.0, 27.0), (44, 176, 33), (40, 512, 30), (362, 214, 20), (330, 610, 36), (176, 531, 22), (22, 640, 34)]
    private static let crumbs: [UInt32] = [0xC98B45, 0xB97A3C, 0xA9682F], coffee: UInt32 = 0x8A5A35
    private static let reach = 2.5, sharpness = 2.0
    let dish: String
    let slot: Int
    let kind: MessKind
    let size: Double
    let sauce, cloth: UInt32
    let dark: Bool
    var id: Int { slot }

    private var place: (x: Double, y: Double, r: Double) {
        let first = Int(Dice(dish)(0, Double(Self.places.count))), (x, y, r) = Self.places[(first + slot * 3) % Self.places.count], any = Dice("\(dish)\(slot)")
        return (x + any(-7, 7), y + any(-7, 7), r * (0.5 + size * 0.38) * any(0.9, 1.1))
    }

    var spot: CGPoint { CGPoint(x: place.x, y: place.y) }

    func drawn() -> UIImage {
        let r = place.r, half = r * Self.reach + 4, paper = UIGraphicsImageRendererFormat()
        paper.scale = Self.sharpness
        return UIGraphicsImageRenderer(size: CGSize(width: half * 2, height: half * 2), format: paper).image { page in
            let pen = page.cgContext, any = Dice("\(dish)\(slot)\(kind)")
            pen.translateBy(x: half, y: half)
            pen.setLineCap(.round)
            layer(pen, dark ? 0.3 : 0.36) { stain(pen, r, any) }
            layer(pen, 0.7) { for _ in 0..<Int((4 * size).rounded()) { speck(pen, any, r * 2.4, any(1.1, 2.3)) } }
        }
    }

    private func layer(_ pen: CGContext, _ alpha: Double, _ draw: () -> Void) {
        pen.saveGState()
        pen.setAlpha(alpha)
        pen.beginTransparencyLayer(auxiliaryInfo: nil)
        draw()
        pen.endTransparencyLayer()
        pen.restoreGState()
    }

    private func soaked(_ color: UInt32) -> CGColor {
        if dark { return UIColor(Color(hex: color)).cgColor }
        func wet(_ shift: UInt32) -> UInt32 { (((color >> shift) & 255) * ((cloth >> shift) & 255) / 255) << shift }
        return UIColor(Color(hex: wet(16) | wet(8) | wet(0))).cgColor
    }

    private func turned(_ pen: CGContext, _ degrees: Double) { pen.rotate(by: degrees * .pi / 180) }

    private func speck(_ pen: CGContext, _ any: Dice, _ far: Double, _ w: Double) {
        let a = any(0, 7), out = far * any(0, 1).squareRoot(), h = w * any(0.6, 0.9)
        pen.saveGState()
        pen.translateBy(x: cos(a) * out, y: sin(a) * out)
        turned(pen, any(0, 90))
        pen.setFillColor(UIColor(Color(hex: Self.crumbs[Int(any(0, 3))])).cgColor)
        pen.fillEllipse(in: CGRect(x: -w, y: -h, width: w * 2, height: h * 2))
        pen.restoreGState()
    }

    private func dot(_ pen: CGContext, _ a: Double, _ far: Double, _ r: Double) -> CGRect { CGRect(x: cos(a) * far - r, y: sin(a) * far - r, width: r * 2, height: r * 2) }

    private func stain(_ pen: CGContext, _ r: Double, _ any: Dice) {
        pen.setFillColor(soaked(sauce))
        pen.setStrokeColor(soaked(sauce))
        switch kind {
        case .splat:
            pen.addPath(blob(any, r * 0.8))
            pen.fillPath()
            for _ in 0..<5 { pen.fillEllipse(in: dot(pen, any(0, 7), r * any(1.3, 1.8), any(1.2, r * 0.15))) }
        case .ring:
            turned(pen, any(0, 360))
            pen.setStrokeColor(soaked(Self.coffee))
            pen.setLineCap(.butt)
            pen.setLineWidth(3)
            pen.addArc(center: .zero, radius: r, startAngle: 0, endAngle: 2 * .pi * 0.78, clockwise: false)
            pen.strokePath()
            pen.setLineWidth(1.1)
            pen.strokeEllipse(in: dot(pen, 0, 0, r - 2.2))
        case .fingers:
            turned(pen, any(-46, -18))
            for (y, long) in [(-0.5, 1.1), (-0.12, 1.5), (0.26, 1.4), (0.58, 0.9)] {
                let from = CGPoint(x: -r * any(0.6, 0.8), y: y * r)
                pen.setLineWidth(any(4.5, 6.5))
                pen.move(to: from)
                pen.addQuadCurve(to: CGPoint(x: from.x + r * long, y: from.y + r * any(-0.08, 0.1)), control: CGPoint(x: from.x + r * 0.6, y: from.y - r * any(0.1, 0.25)))
                pen.strokePath()
            }
        case .crumbs:
            for _ in 0..<20 { speck(pen, any, r * 1.25, any(1.2, 3.6)) }
        case .oil:
            pen.setLineWidth(1.2)
            for i in 0..<8 {
                let drop = dot(pen, any(0, 7), i > 0 ? r * any(0.5, 1.4) : 0, i > 0 ? any(2, r * 0.26) : r * 0.42)
                pen.setFillColor(soaked(sauce).copy(alpha: 0.6)!)
                pen.fillEllipse(in: drop)
                pen.strokeEllipse(in: drop)
            }
        case .fork:
            let bend = any(-9, 9)
            turned(pen, any(20, 70))
            pen.setLineWidth(2.2)
            for y in [-7.5, -2.5, 2.5, 7.5] {
                let from = CGPoint(x: -r * any(1, 1.2), y: y)
                pen.move(to: from)
                pen.addQuadCurve(to: CGPoint(x: from.x + r * any(2, 2.4), y: y), control: CGPoint(x: from.x + r, y: y + bend))
                pen.strokePath()
            }
        case .teeth:
            turned(pen, any(-25, 25))
            for (from, w) in [(-60.0, r * 0.27), (120, r * 0.23)] {
                for i in 0..<6 {
                    pen.saveGState()
                    turned(pen, from + Double(i) * 24)
                    pen.addPath(CGPath(roundedRect: CGRect(x: -w / 2, y: -r * 0.78 - 4.5, width: w, height: 9), cornerWidth: min(3, w / 2), cornerHeight: 3, transform: nil))
                    pen.fillPath()
                    pen.restoreGState()
                }
            }
        }
    }

    private func blob(_ any: Dice, _ r: Double) -> CGPath {
        let points = (0..<18).map { i in
            let a = Double(i) / 18 * 2 * .pi, far = r * (i % 2 == 1 ? any(0.72, 0.9) : any(0.95, 1.5))
            return CGPoint(x: cos(a) * far, y: sin(a) * far)
        }
        func middle(_ a: CGPoint, _ b: CGPoint) -> CGPoint { CGPoint(x: (a.x + b.x) / 2, y: (a.y + b.y) / 2) }
        let path = CGMutablePath()
        path.move(to: middle(points[17], points[0]))
        for i in points.indices { path.addQuadCurve(to: middle(points[i], points[(i + 1) % 18]), control: points[i]) }
        path.closeSubpath()
        return path
    }
}

struct Mess: View {
    let stains: [Stain]
    let room: Room
    @State private var pictures: [Stain: UIImage] = [:]

    var body: some View {
        ZStack(alignment: .topLeading) {
            Color.clear
            ForEach(stains) { stain in
                if let picture = pictures[stain] { Image(uiImage: picture).transition(.scale(scale: 0.1)).position(room.spot(stain.spot)) }
            }
        }
        .task(id: stains) {
            let missing = stains.filter { pictures[$0] == nil }, first = pictures.isEmpty
            let drawn = await Task.detached { missing.map { ($0, $0.drawn()) } }.value
            withAnimation(first ? nil : .spring(duration: 0.4, bounce: 0.5)) { for (stain, picture) in drawn { pictures[stain] = picture } }
        }
        .allowsHitTesting(false).accessibilityHidden(true)
    }
}
