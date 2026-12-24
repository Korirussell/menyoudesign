import SwiftUI

extension Color {
    init(hex: UInt32) { self.init(red: Double(hex >> 16 & 255) / 255, green: Double(hex >> 8 & 255) / 255, blue: Double(hex & 255) / 255) }
    init(light: UInt32, dark: UInt32) { self.init(uiColor: UIColor { UIColor(Color(hex: $0.userInterfaceStyle == .dark ? dark : light)) }) }

    static let paper = Color(light: 0xFFFFFF, dark: 0x4A342A)
    static let ink = Color(light: 0x1A1A1A, dark: 0xFBF1E4)
    static let soft = Color(light: 0x555555, dark: 0xE3D2C1)
    static let quiet = Color(light: 0x757575, dark: 0xCDB7A4)
    static let faint = Color(light: 0x9A9A9A, dark: 0xB9A08C)
    static let pale = Color(light: 0xB0B0B0, dark: 0xA08674)
    static let edge = Color(light: 0xD8D8D8, dark: 0x7A5E4F)
    static let line = Color(light: 0xEFEFEF, dark: 0x5E4538)
    static let card = Color(light: 0xF7F7F7, dark: 0x553D32)
    static let sheet = Color(light: 0xF7F7F7, dark: 0xE9E2D8)
    static let pen = Color(hex: 0x1A1A1A)
    static let mango = Color(hex: 0xF7DA92)
    static let tomato = Color(light: 0xFF4526, dark: 0xF47A5E)
}

extension ShapeStyle where Self == Color {
    static var paper: Color { Color.paper }
}

extension Font {
    enum Heft: String { case light = "Inter-Light", regular = "Inter-Regular", medium = "Inter-Medium" }
    static func inter(_ size: CGFloat, _ heft: Heft = .regular) -> Font { .custom(heft.rawValue, size: size) }
    static func hand(_ size: CGFloat) -> Font { .custom("NanumPen-Regular", size: size) }
}

extension RangeExpression where Self == PartialRangeThrough<DynamicTypeSize> {
    static var readable: Self { ...DynamicTypeSize.xxLarge }
}

struct PillButton: ButtonStyle {
    enum Kind { case ink, outline, quiet }
    var kind = Kind.ink
    @Environment(\.isEnabled) private var enabled

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.inter(kind == .quiet ? 14 : kind == .outline ? 15 : 16, .medium))
            .foregroundStyle(kind == .ink ? .paper : Color.ink)
            .frame(maxWidth: .infinity, minHeight: kind == .quiet ? 46 : 50)
            .background(kind == .ink ? Color.ink : .paper, in: .capsule)
            .overlay { Capsule().strokeBorder(kind == .outline ? Color.ink : kind == .quiet ? Color.edge : .clear, lineWidth: 1.2) }
            .contentShape(.capsule)
            .opacity(enabled ? configuration.isPressed ? 0.8 : 1 : 0.35)
    }
}

extension ButtonStyle where Self == PillButton {
    static var ink: PillButton { PillButton() }
    static var outline: PillButton { PillButton(kind: .outline) }
    static var quiet: PillButton { PillButton(kind: .quiet) }
}

struct Bubble: View {
    let text: String
    var size: CGFloat = 13
    private static let long = 40

    var body: some View {
        Text(text).font(.inter(text.count > Self.long ? size * 0.82 : size)).multilineTextAlignment(.center).foregroundStyle(Color.ink)
            .padding(.horizontal, size > 13 ? 16 : 12).padding(.vertical, size > 13 ? 8 : 5)
            .background(.paper, in: .rect(cornerRadius: 14))
            .overlay { RoundedRectangle(cornerRadius: 14).strokeBorder(Color.ink, lineWidth: 1.2) }
            .fixedSize(horizontal: false, vertical: true)
    }
}

struct Chip: View {
    let label: String
    let on: Bool
    let pick: () -> Void

    var body: some View {
        Button(action: pick) {
            Text(label).font(.inter(12.5)).foregroundStyle(on ? .paper : Color.ink)
                .frame(maxWidth: .infinity, minHeight: 30)
                .background(on ? Color.ink : .paper, in: .capsule)
                .overlay { Capsule().strokeBorder(Color.ink, lineWidth: 1.2) }
        }
        .accessibilityAddTraits(on ? .isSelected : [])
    }
}

struct TopBar: View {
    let title: String
    var note = ""
    let back: () -> Void

    var body: some View {
        HStack(spacing: 6) {
            Button(action: back) { Image("icon-back").frame(width: 44, height: 44).contentShape(.rect) }.accessibilityLabel("Back")
            Text(title).font(.inter(17, .medium))
            Spacer()
            Text(note).font(.inter(12)).foregroundStyle(Color.faint).padding(.trailing, 8)
        }
        .padding(.horizontal, 10)
        .frame(height: 50)
        .overlay(alignment: .bottom) { Color.line.frame(height: 1) }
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
                Text(text).font(.inter(13)).foregroundStyle(.paper).multilineTextAlignment(.center)
                    .padding(.horizontal, 16).padding(.vertical, 9)
                    .background(Color.ink, in: .rect(cornerRadius: 18))
                    .shadow(color: .black.opacity(0.18), radius: 9, y: 6)
            }
            Spacer()
        }
        .padding(.horizontal, 20).padding(.top, 58)
        .animation(.easeOut(duration: 0.25), value: text)
        .allowsHitTesting(false)
    }
}

struct InkField: ViewModifier {
    @FocusState private var typing: Bool

    func body(content: Content) -> some View {
        content.focused($typing).textFieldStyle(.plain).padding(.horizontal, 12).frame(height: 50)
            .overlay { RoundedRectangle(cornerRadius: 10).strokeBorder(typing ? Color.ink : Color.edge, lineWidth: 1.2) }
    }
}

private struct FittedSheet: ViewModifier {
    @State private var height: CGFloat = 300

    func body(content: Content) -> some View {
        content
            .padding(.horizontal, 18).padding(.top, 26).padding(.bottom, 12)
            .fixedSize(horizontal: false, vertical: true)
            .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { height = $0 }
            .presentationDetents([.height(height)])
            .presentationDragIndicator(.visible)
            .presentationCornerRadius(18)
            .presentationBackground(.paper)
    }
}

extension View {
    func inkField() -> some View { modifier(InkField()) }
    func shrinksToFit(_ size: CGSize) -> some View {
        GeometryReader { space in
            scaleEffect(min(1, space.size.height / size.height)).position(x: space.size.width / 2, y: space.size.height / 2)
        }
        .frame(maxWidth: size.width, maxHeight: size.height).layoutPriority(1)
    }

    func fittedSheet() -> some View { dynamicTypeSize(.readable).modifier(FittedSheet()) }
}
