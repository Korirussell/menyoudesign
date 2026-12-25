import SwiftUI

extension Color {
    init(hex: UInt32) { self.init(red: Double(hex >> 16 & 255) / 255, green: Double(hex >> 8 & 255) / 255, blue: Double(hex & 255) / 255) }
    init(light: UInt32, dark: UInt32) { self.init(uiColor: UIColor { UIColor(Color(hex: $0.userInterfaceStyle == .dark ? dark : light)) }) }

    static let paper = Color(light: 0xFFFFFF, dark: 0x4A342A)
    static let ink = Color(light: 0x1A1A1A, dark: 0xFBF1E4)
    static let soft = Color(light: 0x555555, dark: 0xE3D2C1)
    static let quiet = Color(light: 0x757575, dark: 0xCDB7A4)
    static let tray = Color(light: 0xF7F7F7, dark: 0xE9E2D8)
    static let pen = Color(hex: 0x1A1A1A)
    static let coaster = Color(hex: 0xFFF9EC)
    static let mango = Color(hex: 0xF7DA92)
    static let tomato = Color(light: 0xFF4526, dark: 0xF47A5E)
}

extension ShapeStyle where Self == Color {
    static var paper: Color { Color.paper }
}

extension RangeExpression where Self == PartialRangeThrough<DynamicTypeSize> {
    static var readable: Self { ...DynamicTypeSize.xxLarge }
}

struct PillButton: ButtonStyle {
    enum Kind { case main, second, clear }
    var kind = Kind.main
    @Environment(\.isEnabled) private var enabled

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(kind == .main ? .archivo(18, 800) : kind == .second ? .archivo(17, 700) : .archivo(16, 600))
            .foregroundStyle(kind == .main ? .white : kind == .second ? .paper : Color.ink)
            .frame(maxWidth: .infinity, minHeight: kind == .main ? 56 : kind == .second ? 52 : 48)
            .background(kind == .main ? Color.tomato : kind == .second ? .ink : .ink.opacity(0.08), in: .capsule)
            .contentShape(.capsule)
            .opacity(enabled ? configuration.isPressed ? 0.8 : 1 : 0.35)
    }
}

extension ButtonStyle where Self == PillButton {
    static var main: PillButton { PillButton() }
    static var second: PillButton { PillButton(kind: .second) }
    static var clear: PillButton { PillButton(kind: .clear) }
}

struct SheetTitle: View {
    let words: String
    var size = 34.0

    var body: some View {
        Text(words.loose).font(Font(Archivo.cut(size, weight: 900))).tracking(size * -0.048).fixedSize(horizontal: false, vertical: true)
            .frame(maxWidth: .infinity, alignment: .leading)
            .accessibilityLabel(words).accessibilityAddTraits(.isHeader)
    }
}

struct Wordmark: View {
    let size: Double
    var body: some View { Text("menyou").font(Font(Archivo.cut(size, weight: 900))).italic().tracking(size * -0.07).fixedSize().accessibilityLabel("MenYou") }
}

struct Bubble: View {
    let text: String

    var body: some View {
        Text(text).font(.archivo(16, 700)).multilineTextAlignment(.center).foregroundStyle(.paper)
            .padding(.horizontal, 16).padding(.vertical, 9)
            .background(Color.ink, in: .rect(cornerRadius: 20))
            .fixedSize(horizontal: false, vertical: true)
    }
}

struct Chip: View {
    let label: String
    let on: Bool
    let pick: () -> Void

    var body: some View {
        Button(action: pick) {
            Text(label).font(.archivo(14, 600)).foregroundStyle(on ? .paper : Color.ink)
                .frame(maxWidth: .infinity, minHeight: 38)
                .background(on ? Color.ink : .ink.opacity(0.08), in: .capsule).padding(.vertical, 3).contentShape(.rect)
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(on ? .isSelected : [])
    }
}

struct TopBar: View {
    var title = ""
    var note = ""
    let back: () -> Void

    var body: some View {
        HStack {
            Button(action: back) { Icon.back.frame(width: 24, height: 24).frame(width: 44, height: 44).background(Color.paper.opacity(0.6), in: .circle).contentShape(.circle) }.buttonStyle(.plain).accessibilityLabel("Back")
            Spacer()
            Text(note).font(.archivo(14, 600)).foregroundStyle(Color.soft)
        }
        .overlay { Text(title).font(.archivo(17, 700)) }
        .padding(.horizontal, 16).frame(height: 50)
    }
}

struct Shutter: View {
    let label: String
    var color = Color.ink
    let press: () -> Void

    var body: some View {
        Button(action: press) { Circle().fill(color).padding(7).overlay { Circle().strokeBorder(color, lineWidth: 2) }.frame(width: 76, height: 76) }
            .accessibilityLabel(label)
    }
}

struct ToastView: View {
    let text: String

    var body: some View {
        VStack {
            if !text.isEmpty {
                Text(text).font(.archivo(14, 600)).foregroundStyle(.paper).multilineTextAlignment(.center)
                    .padding(.horizontal, 17).padding(.vertical, 10)
                    .background(Color.ink, in: .rect(cornerRadius: 20))
                    .shadow(color: .black.opacity(0.18), radius: 9, y: 6)
            }
            Spacer()
        }
        .padding(.horizontal, 20).padding(.top, 58)
        .animation(.easeOut(duration: 0.25), value: text)
        .allowsHitTesting(false)
    }
}

struct Tape: View {
    var width = 42.0
    var body: some View { Color(hex: 0xF7E2A0).opacity(0.82).frame(width: width, height: width * 0.4) }
}

private struct PaperSlip: ViewModifier {
    let turn: Double

    func body(content: Content) -> some View {
        content.frame(maxWidth: .infinity)
            .background { Rectangle().fill(.paper).shadow(color: Color(hex: 0x280F00).opacity(0.2), radius: 5, y: 7) }
            .overlay(alignment: .top) { Tape(width: 64).rotationEffect(.degrees(-3)).offset(y: -13).allowsHitTesting(false) }
            .rotationEffect(.degrees(turn))
    }
}

private struct FittedSheet: ViewModifier {
    @State private var height = 300.0

    func body(content: Content) -> some View {
        ScrollView {
            content.padding(.horizontal, 22).padding(.top, 30).padding(.bottom, 12)
                .onGeometryChange(for: Double.self) { $0.size.height } action: { height = $0 }
        }
        .scrollIndicators(.hidden).scrollBounceBehavior(.basedOnSize)
        .presentationDetents([.height(height)])
        .presentationDragIndicator(.visible)
        .presentationCornerRadius(38)
        .presentationBackground(.paper)
    }
}

extension View {
    func onPaperSlip(turn: Double = -1) -> some View { modifier(PaperSlip(turn: turn)) }
    func shrinksToFit(_ size: CGSize) -> some View {
        GeometryReader { space in
            scaleEffect(min(1, space.size.height / size.height)).position(x: space.size.width / 2, y: space.size.height / 2)
        }
        .frame(maxWidth: size.width, maxHeight: size.height).layoutPriority(1)
    }

    func fittedSheet() -> some View { dynamicTypeSize(.readable).modifier(FittedSheet()) }
}
