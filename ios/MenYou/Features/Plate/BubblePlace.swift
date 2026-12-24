import CoreGraphics

struct BubblePlace {
    static let widths = [262.0, 320, 190]
    private static let faceCost = 6.0, mouthCost = 4.0, hatCost = 4.0, nameCost = 1.6, thingCost = 0.6, farCost = 5.0, step = 12.0, edge = 6.0, overName = 60.0
    let faces: [Head.Pose], speaker: Head.Pose, things: [CGRect], bounds: CGRect, nameTop: Double

    init(seating: Seating, nameTop: Double, faces: [Head.Pose], speaker: Head.Pose) {
        let middle = PlateStage.middle
        self.faces = faces
        self.speaker = speaker
        self.nameTop = nameTop + middle.y
        things = seating.things.map { CGRect(x: $0.centre.x - $0.half.width + middle.x, y: $0.centre.y - $0.half.height + middle.y, width: $0.half.width * 2, height: $0.half.height * 2) }
        bounds = seating.bounds.offsetBy(dx: middle.x, dy: middle.y).insetBy(dx: Self.edge, dy: 0)
    }

    private static func outline(_ head: Head.Pose, from top: Double, to bottom: Double) -> CGRect { CGRect(x: head.x - 31 * head.s, y: head.y + top * head.s, width: 62 * head.s, height: (bottom - top) * head.s) }

    private static func shared(_ a: CGRect, _ b: CGRect) -> Double {
        max(0, min(a.maxX, b.maxX) - max(a.minX, b.minX)) * max(0, min(a.maxY, b.maxY) - max(a.minY, b.minY))
    }

    func covered(by bubble: CGRect) -> Double { faces.map { Self.shared(bubble, Self.outline($0, from: -52, to: 31)) }.max() ?? 0 }

    func best(of sizes: [CGSize], near wanted: CGPoint) -> (size: CGSize, centre: CGPoint) {
        let faces = faces.map { Self.outline($0, from: -52, to: 31) }, mouth = Self.outline(speaker, from: -8, to: 31), hat = Self.outline(speaker, from: -52, to: -8)
        let name = CGRect(x: bounds.minX, y: nameTop, width: bounds.width, height: 200), lowest = nameTop + Self.overName
        var best = (size: sizes[0], centre: wanted), least = Double.infinity
        for size in sizes where size.width <= bounds.width {
            for x in stride(from: bounds.minX + size.width / 2, through: bounds.maxX - size.width / 2, by: Self.step) {
                for y in stride(from: bounds.minY + size.height / 2, through: max(bounds.minY + size.height / 2, lowest - size.height / 2), by: Self.step) {
                    var cost = hypot(x - wanted.x, y - wanted.y) * Self.farCost
                    guard cost < least else { continue }
                    let box = CGRect(x: x - size.width / 2, y: y - size.height / 2, width: size.width, height: size.height)
                    cost += Self.shared(box, mouth) * Self.mouthCost + Self.shared(box, hat) * Self.hatCost + Self.shared(box, name) * Self.nameCost
                    for face in faces { cost += Self.shared(box, face) * Self.faceCost }
                    for thing in things { cost += Self.shared(box, thing) * Self.thingCost }
                    if cost < least { (best, least) = ((size, CGPoint(x: x, y: y)), cost) }
                }
            }
        }
        return best
    }
}
