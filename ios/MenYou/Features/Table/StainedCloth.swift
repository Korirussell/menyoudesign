import UIKit

@MainActor
final class StainedCloth {
    private struct Mark { let layer = StillLayer(); var stain: Stain?, spread = 0.0, wanted = 0.0, seen = 0.0, chewed = 0.0, isEating = false }
    private static let first = 0.4, more = 0.2, smallest = 0.55, comes = 0.3, goes = 0.7, chews = 0.3, spreads = 9.0
    let layer = StillLayer()
    private var marks: [String: Mark] = [:]

    func lay(_ stains: [Stain], in room: Room, above name: Double) {
        for (who, mark) in marks where mark.stain != nil && !stains.contains(where: { $0.who == who }) { clear(who) }
        for stain in stains {
            let mark = mark(of: stain.who), spot = stain.spot(in: room, above: name)
            mark.layer.position = CGPoint(x: spot.x - room.middle.x, y: spot.y - room.middle.y)
            guard mark.stain != stain else { continue }
            marks[stain.who]?.stain = stain
            Task {
                let picture = await Task.detached(priority: .userInitiated) { stain.drawn() }.value
                guard marks[stain.who]?.stain == stain else { return }
                mark.layer.bounds.size = picture.size
                mark.layer.contents = picture.cgImage
            }
        }
    }

    func eat(_ who: String, now: Bool = false) {
        let mark = mark(of: who)
        guard !mark.isEating else { return }
        marks[who]?.isEating = true
        marks[who]?.chewed = 0
        marks[who]?.wanted = Self.first
        marks[who]?.spread = now ? Self.first : 0
        if now { marks[who]?.seen = 1 }
    }

    func bite(_ who: String) {
        guard let mark = marks[who], mark.isEating else { return }
        marks[who]?.wanted = min(1, mark.wanted + Self.more)
    }

    func chew(_ who: String, _ dt: Double) {
        guard let mark = marks[who], mark.isEating, mark.wanted < 1 else { return }
        marks[who]?.chewed = mark.chewed + dt
        guard mark.chewed + dt > Self.chews else { return }
        marks[who]?.chewed = 0
        bite(who)
    }

    func clear(_ who: String) { marks[who]?.isEating = false }

    func tick(_ dt: Double, still: Bool) {
        for (who, mark) in marks where mark.isEating ? mark.seen < 1 || mark.spread != mark.wanted : mark.seen > 0 {
            var mark = mark
            mark.seen = mark.isEating ? min(1, mark.seen + dt / Self.comes) : max(0, mark.seen - dt / Self.goes)
            if mark.isEating {
                let next = mark.spread + (mark.wanted - mark.spread) * min(1, dt * Self.spreads)
                mark.spread = abs(mark.wanted - next) < 0.005 ? mark.wanted : next
            }
            let size = still ? 1 : Self.smallest + (1 - Self.smallest) * mark.spread
            mark.layer.opacity = Float(mark.isEating ? mark.seen : mark.seen * mark.seen)
            mark.layer.setAffineTransform(CGAffineTransform(scaleX: size, y: size))
            marks[who] = mark
        }
    }

    private func mark(of who: String) -> Mark {
        if let mark = marks[who] { return mark }
        let mark = Mark()
        mark.layer.opacity = 0
        layer.addSublayer(mark.layer)
        marks[who] = mark
        return mark
    }
}
