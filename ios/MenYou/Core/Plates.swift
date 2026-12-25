import SwiftUI

enum PlateStyle: String, CaseIterable {
    case porcelain, paper, diner, tray, foil, cloche, photo

    var name: String {
        switch self {
        case .porcelain: "Porcelain"
        case .paper: "Paper plate"
        case .diner: "Diner"
        case .tray: "Cafeteria tray"
        case .foil: "Tin foil"
        case .cloche: "Fancy"
        case .photo: "Just the photo"
        }
    }

}

struct PlateView: View {
    let style: PlateStyle

    var body: some View {
        switch style {
        case .porcelain, .photo: Porcelain()
        case .paper: PaperPlate()
        case .diner: DinerPlate()
        case .tray: Tray()
        case .foil: Foil()
        case .cloche: Cloche()
        }
    }
}

private struct Porcelain: View {
    var body: some View {
        Circle().fill(.white).frame(width: 256, height: 256)
            .shadow(color: .black.opacity(0.06), radius: 5, y: 6)
            .overlay { Circle().strokeBorder(Color.pen, lineWidth: 1.4) }
            .overlay { Circle().strokeBorder(Color(hex: 0xD6D6D6), lineWidth: 1.2).padding(17.4) }
    }
}

private struct PaperPlate: View {
    var body: some View {
        Scallops(count: 40, depth: 5).fill(.white).frame(width: 258, height: 258)
            .shadow(color: .black.opacity(0.06), radius: 5, y: 6)
            .overlay { Scallops(count: 40, depth: 5).stroke(Color.pen, lineWidth: 1.4) }
            .overlay { Circle().inset(by: 18).stroke(Color(hex: 0xDADADA), style: StrokeStyle(lineWidth: 16, dash: [1.4, 7])) }
            .overlay { Circle().strokeBorder(Color(hex: 0xD6D6D6), lineWidth: 1.2).padding(28) }
    }
}

private struct DinerPlate: View {
    private static let blue = Color(hex: 0x86B3DE)

    var body: some View {
        Circle().fill(.white).frame(width: 256, height: 256)
            .shadow(color: .black.opacity(0.06), radius: 5, y: 6)
            .overlay { Circle().inset(by: 14).stroke(Self.blue, style: StrokeStyle(lineWidth: 10, dash: [11, 11])) }
            .overlay { Circle().inset(by: 24).stroke(Self.blue, style: StrokeStyle(lineWidth: 10, dash: [10, 10], dashPhase: 10)) }
            .overlay { Circle().strokeBorder(Color.pen, lineWidth: 1.4) }
            .overlay { Circle().strokeBorder(Self.blue, lineWidth: 1.6).padding(34) }
    }
}

private struct Tray: View {
    var body: some View {
        RoundedRectangle(cornerRadius: 26).fill(Color(hex: 0xC6E0BE)).frame(width: 328, height: 256)
            .shadow(color: .black.opacity(0.08), radius: 5, y: 6)
            .overlay { RoundedRectangle(cornerRadius: 26).strokeBorder(Color.pen, lineWidth: 1.4) }
            .overlay { RoundedRectangle(cornerRadius: 18).strokeBorder(Color.pen.opacity(0.25), lineWidth: 1.2).padding(10) }
            .overlay { Circle().fill(.white).padding(16).overlay { Circle().strokeBorder(Color.pen, lineWidth: 1.2).padding(16) } }
            .overlay(alignment: .topTrailing) { Well(width: 46, height: 46).padding(18) }
            .overlay(alignment: .bottomLeading) { Well(width: 34, height: 70).padding(18) }
    }

    private struct Well: View {
        let width, height: Double
        var body: some View {
            RoundedRectangle(cornerRadius: 10).fill(.white.opacity(0.55)).overlay { RoundedRectangle(cornerRadius: 10).strokeBorder(Color.pen.opacity(0.4), lineWidth: 1.2) }.frame(width: width, height: height)
        }
    }
}

private struct Foil: View {
    private static let box = CGSize(width: 300, height: 260)
    private static let sheet = VectorPath("M14 26L58 10L104 22L150 6L200 20L252 8L288 30L280 78L294 130L282 182L292 232L246 250L196 238L148 254L98 240L50 252L10 230L20 180L6 130L18 80Z", in: box)
    private static let creases = VectorPath("M14 26L70 74L58 10M104 22L92 60M252 8L232 66L288 30M294 130L246 122M292 232L236 194L246 250M148 254L156 214M10 230L66 190L50 252M6 130L52 138M200 20L190 54M98 240L104 208", in: box)

    var body: some View {
        Self.sheet.fill(LinearGradient(colors: [Color(hex: 0xF4F4F4), Color(hex: 0xCFCFCF), Color(hex: 0xEDEDED), Color(hex: 0xBDBDBD), Color(hex: 0xE6E6E6)], startPoint: .topLeading, endPoint: .bottomTrailing))
            .shadow(color: .black.opacity(0.1), radius: 5, y: 6)
            .overlay { Self.creases.stroke(.white, lineWidth: 2.4).offset(x: 1, y: 1) }
            .overlay { Self.creases.stroke(Color(hex: 0x9A9A9A), lineWidth: 1) }
            .overlay { Self.sheet.stroke(Color.pen, style: StrokeStyle(lineWidth: 1.4, lineJoin: .round)) }
            .frame(width: Self.box.width, height: Self.box.height)
    }
}

private struct Cloche: View {
    private static let box = CGSize(width: 200, height: 130)
    private static let dome = VectorPath("M10 112C10 50 50 18 100 18C150 18 190 50 190 112Z", in: box)
    private static let rim = VectorPath("M2 112H198V122H2Z", in: box)
    private static let shine = VectorPath("M34 92C36 64 54 44 80 36", in: box)

    var body: some View {
        Porcelain()
            .overlay { Circle().strokeBorder(Color.mango, lineWidth: 5).padding(6) }
            .background(alignment: .topTrailing) { lid.frame(width: 200, height: 130).rotationEffect(.degrees(38)).offset(x: 62, y: -22) }
    }

    private var lid: some View {
        ZStack {
            Self.dome.fill(LinearGradient(colors: [.white, Color(hex: 0xD2D2D2)], startPoint: .topLeading, endPoint: .bottomTrailing))
            Self.dome.stroke(Color.pen, lineWidth: 1.4)
            Self.shine.stroke(.white, style: StrokeStyle(lineWidth: 6, lineCap: .round))
            Self.rim.fill(Color.mango)
            Self.rim.stroke(Color.pen, lineWidth: 1.4)
            Circle().fill(Color.mango).overlay { Circle().strokeBorder(Color.pen, lineWidth: 1.4) }.frame(width: 18, height: 18).position(x: 100, y: 10)
        }
    }
}

private struct Scallops: Shape {
    let count: Int
    let depth: Double

    func path(in rect: CGRect) -> Path {
        let middle = CGPoint(x: rect.midX, y: rect.midY), radius = rect.width / 2 - depth
        return Path { path in
            for step in 0...count * 8 {
                let angle = Double(step) / Double(count * 8) * 2 * .pi, reach = radius + depth * abs(sin(angle * Double(count) / 2))
                let spot = CGPoint(x: middle.x + cos(angle) * reach, y: middle.y + sin(angle) * reach)
                step == 0 ? path.move(to: spot) : path.addLine(to: spot)
            }
            path.closeSubpath()
        }
    }
}

struct CleanPlate: View {
    var dregs: Color?
    var gold = false
    private static let sparkle = VectorPath("M20 2Q22 18 38 20Q22 22 20 38Q18 22 2 20Q18 18 20 2Z", in: CGSize(width: 40, height: 40))

    var body: some View {
        dish
            .overlay { if let dregs { EmptyGlass(color: dregs).scaleEffect(0.95).offset(y: -20) } }
            .overlay { Text(gold ? "golden plate" : dregs == nil ? "clean plate" : "all gone").font(Font(Archivo.giant(29))).tracking(-1.7).foregroundStyle(Color.pen).offset(y: dregs == nil ? 0 : 76) }
            .overlay { sparkle(34).offset(x: 78, y: -70) }
            .overlay { sparkle(20).offset(x: 102, y: -38) }
            .overlay { sparkle(24).offset(x: -84, y: 66) }
    }

    @ViewBuilder private var dish: some View {
        if gold {
            Circle().fill(Color(hex: 0xF5C445)).overlay { Circle().strokeBorder(Color.pen, lineWidth: 1.4) }
                .overlay { Circle().fill(Color(hex: 0xFFDF85)).overlay { Circle().strokeBorder(Color(hex: 0xC48A12), lineWidth: 1.6) }.padding(24) }
                .overlay { Circle().trim(from: 0.55, to: 0.7).stroke(Color(hex: 0xFFF3CC), style: StrokeStyle(lineWidth: 7, lineCap: .round)).padding(12) }
                .frame(width: 256, height: 256)
        } else {
            PlateView(style: .porcelain).overlay { Circle().fill(Color(hex: 0xEDF4F8)).frame(width: 252, height: 252).blendMode(.multiply) }
        }
    }

    private func sparkle(_ size: Double) -> some View {
        Self.sparkle.fill(gold ? .white : Color.mango).overlay { Self.sparkle.stroke(Color.pen, lineWidth: 1.2) }
            .frame(width: size, height: size)
    }
}

struct EmptyGlass: View {
    static let box = CGSize(width: 120, height: 150)
    private static let glass = VectorPath("M12 6H108L95 140Q60 149 25 140Z", in: box), dregs = VectorPath("M23 121Q60 129 97 121L95 140Q60 149 25 140Z", in: box), shine = VectorPath("M24 20L33 112", in: box)
    let color: Color

    var body: some View {
        ZStack {
            Self.glass.fill(Color(hex: 0xEDF4F8).opacity(0.9))
            Self.dregs.fill(color)
            ice.rotationEffect(.degrees(-14)).offset(x: -13, y: 40)
            ice.rotationEffect(.degrees(20)).offset(x: 18, y: 44)
            Self.shine.stroke(.white, style: StrokeStyle(lineWidth: 6, lineCap: .round))
            Self.glass.stroke(Color.pen, style: StrokeStyle(lineWidth: 2.4, lineJoin: .round))
        }
        .frame(width: Self.box.width, height: Self.box.height)
    }

    private var ice: some View {
        RoundedRectangle(cornerRadius: 5).fill(.white.opacity(0.85)).overlay { RoundedRectangle(cornerRadius: 5).strokeBorder(Color.pen, lineWidth: 1.6) }.frame(width: 25, height: 25)
    }
}
