import SwiftUI

struct TableThing: View {
    let thing: Setting
    let picture: UIImage?

    var body: some View {
        switch thing.kind {
        case .drink: Image(uiImage: picture ?? UIImage()).resizable().scaledToFit().frame(width: 88, height: 100)
        case .receipt: slip
        case .place: coaster
        case .photo: polaroid
        }
    }

    private var slip: some View {
        VStack(spacing: 1) {
            Text(thing.from ?? "it was").font(.system(size: 9, weight: .medium, design: .monospaced)).tracking(-0.45)
            Text(thing.total ?? "").font(Font(Archivo.cut(21, weight: 900))).tracking(-1).minimumScaleFactor(0.5)
        }
        .lineLimit(1).foregroundStyle(Color.pen).padding(.horizontal, 5).padding(.top, 9).padding(.bottom, 13)
        .frame(width: 74).background(.white, in: Torn())
    }

    private var coaster: some View {
        let name = thing.name ?? "", home = name == Setting.homemade
        return VStack(spacing: 1) {
            (home ? Icon.house : .pin).frame(width: 17, height: 17)
            Text(name.lowercased()).font(Font(Archivo.cut(name.count > 13 ? 12.5 : 14, weight: 800))).tracking(-0.56).lineSpacing(-3).minimumScaleFactor(0.6).multilineTextAlignment(.center).lineLimit(3).frame(maxWidth: 66)
        }
        .foregroundStyle(Color.pen).padding(6).frame(width: 84, height: 84)
        .background { Circle().fill(Color(hex: 0xFFF9EC)).overlay { Circle().inset(by: 4.75).stroke(Color.pen, lineWidth: 1.5) } }
    }

    private var polaroid: some View {
        VStack(spacing: 0) {
            Color(hex: 0x8A5238).overlay { Image(uiImage: picture ?? UIImage()).resizable().scaledToFill() }.frame(width: 80, height: 78).clipped()
            Text(thing.caption ?? "").font(.custom("NanumPen-Regular", fixedSize: 15)).foregroundStyle(Color.pen).lineLimit(1).minimumScaleFactor(0.6).frame(height: 20)
        }
        .padding([.horizontal, .top], 6).frame(width: 92).background(.white)
        .overlay(alignment: .top) { Color(hex: 0xF7E2A0).opacity(0.82).frame(width: 42, height: 17).rotationEffect(.degrees(-3)).offset(y: -9) }
    }
}

extension TableThing {
    static let plateWidth = 300.0
    static let sizes: [Setting.Kind: CGSize] = [.drink: CGSize(width: 66, height: 100), .receipt: CGSize(width: 74, height: 60), .place: CGSize(width: 84, height: 84), .photo: CGSize(width: 92, height: 112)]

    var name: String {
        switch thing.kind {
        case .drink: "drink"
        case .receipt: "receipt, \([thing.from, thing.total].compactMap { $0 }.joined(separator: ", "))"
        case .place: "place, \(thing.name ?? "")"
        case .photo: "photo\(thing.caption.map { ", " + $0 } ?? "")"
        }
    }

    var bigger: Double {
        switch thing.kind {
        case .drink, .receipt: 2.5
        case .place: 2.3
        case .photo: 2.7
        }
    }
}

private struct Torn: Shape {
    func path(in rect: CGRect) -> Path {
        Path { path in
            path.addLines([CGPoint(x: 0, y: 0), CGPoint(x: rect.maxX, y: 0)] + (0...12).map { CGPoint(x: rect.maxX * (1 - Double($0) / 12), y: rect.maxY * ($0 % 2 == 0 ? 0.91 : 1)) })
            path.closeSubpath()
        }
    }
}
