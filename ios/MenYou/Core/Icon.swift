import SwiftUI

struct Icon: View {
    private static let box = CGSize(width: 24, height: 24)
    static let mic = Icon("M9 6Q9 3 12 3Q15 3 15 6V11Q15 14 12 14Q9 14 9 11Z M5.5 11.5C5.5 20 18.5 20 18.5 11.5 M12 18V21")
    static let talk = Icon("M8 4.5H16Q20.5 4.5 20.5 9V11.5Q20.5 16 16 16H11.5L7 20V16Q3.5 15.5 3.5 11.5V9Q3.5 4.5 8 4.5Z M8.5 10.3V10.4M12 10.3V10.4M15.5 10.3V10.4")
    static let play = Icon("M8 5.5V18.5L18.5 12Z", filled: true)
    static let pause = Icon("M7 5.5H10V18.5H7Z M14 5.5H17V18.5H14Z", filled: true)
    static let stop = Icon("M9 7H15Q17 7 17 9V15Q17 17 15 17H9Q7 17 7 15V9Q7 7 9 7Z", filled: true)
    static let camera = Icon("M4 8.5H7.5L9 6H15L16.5 8.5H20V19H4Z M15.4 13.5C15.4 9 8.6 9 8.6 13.5C8.6 18 15.4 18 15.4 13.5Z")
    static let feed = Icon("M4 7H20M4 12H20M4 17H14")
    static let table = Icon([(4, 4), (13, 4), (4, 13), (13, 13)].map { x, y in "M\(x + 2) \(y)H\(x + 5)Q\(x + 7) \(y) \(x + 7) \(y + 2)V\(y + 5)Q\(x + 7) \(y + 7) \(x + 5) \(y + 7)H\(x + 2)Q\(x) \(y + 7) \(x) \(y + 5)V\(y + 2)Q\(x) \(y) \(x + 2) \(y)Z" }.joined())
    static let house = Icon("M4 11L12 4L20 11M6.5 9.5V19H17.5V9.5M10 19V14H14V19")
    static let pin = Icon("M12 21C7.5 16 5.5 13 5.5 10C5.5 1.4 18.5 1.4 18.5 10C18.5 13 16.5 16 12 21Z M14.2 10C14.2 7.1 9.8 7.1 9.8 10C9.8 12.9 14.2 12.9 14.2 10Z")
    static let bill = Icon("M6 3.5H18V20.5L16 19.1L14 20.5L12 19.1L10 20.5L8 19.1L6 20.5Z M9.5 8.5H14.5M9.5 12.5H14.5")
    static let picture = Icon("M4 4H20V20H4Z M4 15.5H20M8.5 12.5C8.5 7.8 15.5 7.8 15.5 12.5 M13.6 8C13.6 5.9 10.4 5.9 10.4 8C10.4 10.1 13.6 10.1 13.6 8Z")
    static let close = Icon("M6 6L18 18M18 6L6 18")
    static let back = Icon("M15 5L8 12L15 19")
    private let shape: VectorPath
    private let filled: Bool

    private init(_ lines: String, filled: Bool = false) {
        shape = VectorPath(lines, in: Self.box)
        self.filled = filled
    }

    var body: some View {
        GeometryReader { space in
            shape.stroke(style: StrokeStyle(lineWidth: 1.7 * space.size.width / 24, lineCap: .round, lineJoin: .round)).background { if filled { shape.fill() } }
        }
        .aspectRatio(1, contentMode: .fit)
    }
}
