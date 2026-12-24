import SwiftUI

enum MessKind: Int, CaseIterable {
    case teeth, crumbs, ring, fingers, splat, oil, fork, drips, splash
    static let eaten = 7, drunk: [MessKind] = [.drips, .ring, .splash]
}

extension Feed {
    func mess(of who: String, drunk: Bool) -> MessKind {
        var taken: [String: Int] = [:]
        let kinds = MessKind.eaten
        for member in members {
            let first = Int(Gibberish.hash(member.id) % UInt32(kinds))
            taken[member.id] = (0..<kinds).map { (first + $0) % kinds }.first { !taken.values.contains($0) } ?? first
        }
        return drunk ? MessKind.drunk[(taken[who] ?? 0) % MessKind.drunk.count] : MessKind(rawValue: taken[who] ?? 0) ?? .crumbs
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
    private static let places = [(338.0, 520.0, 27.0), (44, 176, 33), (40, 508, 30), (362, 214, 20), (176, 531, 22), (374, 440, 24), (18, 440, 26), (252, 530, 20), (14, 244, 24), (296, 176, 22)]
    private static let plate = CGPoint(x: 195, y: 338), rim = 190.0, overName = 1.25
    private static let crumbs: [UInt32] = [0xC98B45, 0xB97A3C, 0xA9682F], coffee: UInt32 = 0x8A5A35
    private static let reach = 2.5, sharpness = 2.0
    let dish, who: String
    let kind: MessKind
    let isWet: Bool
    let place: Int
    let size: Double
    let sauce, cloth: UInt32
    let dark: Bool
    var id: String { who }

    static func place(toward angle: Double, free: [Int]) -> Int {
        let x = plate.x + cos(angle) * rim, y = plate.y + sin(angle) * rim
        func far(_ i: Int) -> Double { hypot(places[i].0 - x, places[i].1 - y) }
        return (free.isEmpty ? Array(places.indices) : free).min { far($0) < far($1) }!
    }

    static var everyPlace: [Int] { Array(places.indices) }

    private var r: Double { Self.places[place].2 * (0.5 + size * 0.38) * Dice("\(dish)\(who)")(0.9, 1.1) }

    func spot(in room: Room, above name: Double) -> CGPoint {
        let any = Dice("\(who)\(dish)"), at = room.spot(CGPoint(x: Self.places[place].0 + any(-7, 7), y: Self.places[place].1 + any(-7, 7)))
        return CGPoint(x: at.x, y: min(at.y, name - r * Self.overName))
    }

    func drawn() -> UIImage {
        let r = r, half = r * Self.reach + 4, paper = UIGraphicsImageRendererFormat()
        paper.scale = Self.sharpness
        return UIGraphicsImageRenderer(size: CGSize(width: half * 2, height: half * 2), format: paper).image { page in
            let pen = page.cgContext, any = Dice("\(dish)\(who)\(kind)")
            pen.translateBy(x: half, y: half)
            pen.setLineCap(.round)
            layer(pen, dark ? 0.3 : isWet ? 0.46 : 0.36) { stain(pen, r, any) }
            if !isWet { layer(pen, 0.7) { for _ in 0..<Int((4 * size).rounded()) { speck(pen, any, r * 2.4, any(1.1, 2.3)) } } }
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
        if dark || isWet { return UIColor(Color(hex: color)).cgColor }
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
        case .drips:
            turned(pen, any(-30, 30))
            for i in 0..<5 {
                let w = r * (0.3 - Double(i) * 0.045) * any(0.8, 1.15), x = -r + Double(i) * r * 0.5, y = any(-0.16, 0.16) * r
                pen.fillEllipse(in: CGRect(x: x - w * 1.25, y: y - w, width: w * 2.5, height: w * 2))
            }
        case .splash:
            pen.addPath(blob(any, r * 0.5))
            pen.fillPath()
            for i in 0..<9 {
                pen.saveGState()
                turned(pen, Double(i) * 40 + any(-12, 12))
                let w = any(1.6, r * 0.13)
                pen.fillEllipse(in: CGRect(x: r * any(0.85, 1.35), y: -w, width: w * any(2, 3.6), height: w * 2))
                pen.restoreGState()
            }
        case .ring:
            turned(pen, any(0, 360))
            pen.setStrokeColor(soaked(isWet ? sauce : Self.coffee))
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

extension Dish {
    @MainActor func stains(for app: AppState, cloth: UInt32, dark: Bool) -> [Stain] {
        guard let feed = app.feed, let sauce = app.pantry.outlines[photo]?.sauce ?? (isCutout ? nil : FoodOutline.gravy) else { return [] }
        let food = isCutout ? Food.cutSize : Food.photoSize, hidden = feed.hidden ?? []
        var free = Stain.everyPlace
        return bites.enumerated().filter { !hidden.contains($0.element) }.map { slot, who in
            let bite = isDrink ? CGPoint(x: food.width * (slot % 2 == 0 ? 0.8 : 0.2), y: food.height * (slot % 4 < 2 ? 0.2 : 0.8)) : PlateStage.bite(slot, of: self, by: who, app: app).spot, place = Stain.place(toward: atan2(bite.y - food.height / 2, bite.x - food.width / 2), free: free)
            free.removeAll { $0 == place }
            return Stain(dish: id, who: who, kind: feed.mess(of: who, drunk: isDrink), isWet: isDrink, place: place, size: self.bite(by: who).scale, sauce: sauce, cloth: cloth, dark: dark)
        }
    }
}
