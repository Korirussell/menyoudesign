#if DEBUG
import SwiftUI

@MainActor
enum SeatCheck {
    static func result(for app: AppState) -> String {
        guard let feed = app.feed else { return "no feed" }
        var worst = 0.0, squeezed = 0, closest = Double.infinity, tables = 0, smallest = 1.0
        func check(_ dish: Dish, _ guests: [(who: String, chair: Int)], in room: Room) {
            let seating = room.seating(for: dish), seats = seating.seats(for: guests)
            tables += 1
            for (who, seat) in seats {
                worst = max(worst, seating.covered(seat))
                smallest = min(smallest, seat.size)
                for (other, theirs) in seats where other != who { closest = min(closest, hypot(seat.x - theirs.x, seat.y - theirs.y) / max(seat.size, theirs.size)) }
                if !seating.fits(seat, among: seats.filter { $0.key != who }.map(\.value)) { squeezed += 1 }
            }
        }
        for room in [Room(size: CGSize(width: 402, height: 874), top: 62), Room(size: CGSize(width: 375, height: 667), top: 20), Room(size: CGSize(width: 440, height: 956), top: 62)] {
            for dish in feed.dishes {
                check(dish, dish.guests(hidden: []).map { ($0, feed.chair(of: $0)) }, in: room)
                check(dish, (0..<9).map { ("\($0)", $0) }, in: room)
            }
            for var dish in feed.dishes where dish.setting.count == Setting.Kind.allCases.count {
                for _ in 0..<40 {
                    for i in dish.setting.indices {
                        dish.setting[i].x = .random(in: -0.5...0.5)
                        dish.setting[i].y = .random(in: -0.5...0.5)
                    }
                    check(dish, (0..<9).map { ("\($0)", $0) }, in: room)
                }
            }
        }
        return "SEATS \(tables) tables, covered at most \(Int(worst.rounded(.up))), squeezed \(squeezed), smallest head \(smallest), closest \(Int(closest))"
    }
}
#endif
