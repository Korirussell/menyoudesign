import SwiftUI

enum TableSize { static let width = 390.0, height = 844.0 }

struct Room: Equatable {
    static let nameUp = 199.0, side = 16.0
    private static let header = 99.0, nameRoom = 94.0, wanted = 405.0, middleAt = 192.0
    let size: CGSize
    let top: Double

    static let table = Room(size: CGSize(width: TableSize.width, height: TableSize.height), top: 47)

    private var space: Double { size.height - top - Self.header - Self.nameUp - Self.nameRoom }
    var nameWide: Double { size.width - Self.side * 2 + 2 }
    var across: Double { size.width / TableSize.width }
    var unit: Double { min(space / Self.wanted, across) }
    var middle: CGPoint { CGPoint(x: size.width / 2, y: top + Self.header + space * Self.middleAt / Self.wanted) }

    func spot(_ thing: Setting) -> CGPoint {
        let half = 34 * unit
        return CGPoint(x: min(size.width - half, max(half, middle.x + thing.x * TableThing.plateWidth * unit)), y: middle.y + thing.y * TableThing.plateWidth * unit)
    }

    func spot(_ mess: CGPoint) -> CGPoint { CGPoint(x: mess.x * across, y: mess.y * size.height / TableSize.height) }
}
