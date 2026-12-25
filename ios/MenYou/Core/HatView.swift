import SwiftUI

struct HatView: View {
    let color: Color
    private static let box = CGSize(width: 40, height: 36)
    private static let puff = VectorPath("M8.5 25C2.5 24.5 1 15.5 6 12.2C4.6 5.6 12.4 2 17 5.6C19.2 0.8 27.6 0.6 28.6 5.8C33.6 3 40.4 8 36.4 14C40 18.6 36.6 25 31.5 25Z", in: box)
    private static let folds = VectorPath("M14.5 24C13.4 19 14.2 14 16.6 10.6M25.5 24C26.6 19 25.8 14 23.4 10.6", in: box)
    private static let band = VectorPath("M8.5 23.5H31.5L30.6 32.6Q20 35 9.4 32.6Z", in: box)

    var body: some View {
        GeometryReader { space in
            let pen = StrokeStyle(lineWidth: 1.5 * space.size.width / 40, lineCap: .round, lineJoin: .round)
            ZStack {
                Self.puff.fill(color)
                Self.puff.stroke(Color.pen, style: pen)
                Self.folds.stroke(Color.pen, lineWidth: space.size.width / 40)
                Self.band.fill(.white)
                Self.band.stroke(Color.pen, style: pen)
            }
        }
        .aspectRatio(40 / 36, contentMode: .fit)
    }
}
