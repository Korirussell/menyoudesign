import SwiftUI

extension Color {
    init(hex: UInt32) { self.init(red: Double(hex >> 16 & 255) / 255, green: Double(hex >> 8 & 255) / 255, blue: Double(hex & 255) / 255) }
    static let ink = Color(hex: 0x1A1A1A)
    static let quiet = Color(hex: 0x8A8A8A)
    static let faint = Color(hex: 0x9A9A9A)
    static let line = Color(hex: 0xEFEFEF)
    static let edge = Color(hex: 0xD8D8D8)
    static let card = Color(hex: 0xF7F7F7)
    static let mango = Color(hex: 0xF7DA92)
}

extension Font {
    enum Heft: String { case light = "Inter-Light", regular = "Inter-Regular", medium = "Inter-Medium" }
    static func inter(_ size: CGFloat, _ heft: Heft = .regular) -> Font { .custom(heft.rawValue, fixedSize: size) }
    static func hand(_ size: CGFloat) -> Font { .custom("NanumPen-Regular", fixedSize: size) }
}

struct PillButton: ButtonStyle {
    enum Kind { case ink, outline, quiet }
    var kind = Kind.ink
    @Environment(\.isEnabled) private var enabled

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.inter(kind == .quiet ? 14 : kind == .outline ? 15 : 16, .medium))
            .foregroundStyle(kind == .ink ? .white : Color.ink)
            .frame(maxWidth: .infinity, minHeight: kind == .quiet ? 46 : 50)
            .background(kind == .ink ? Color.ink : .white, in: .capsule)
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

    var body: some View {
        Text(text).font(.inter(size)).multilineTextAlignment(.center).foregroundStyle(Color.ink)
            .padding(.horizontal, size > 13 ? 16 : 12).padding(.vertical, size > 13 ? 8 : 5)
            .background(.white, in: .rect(cornerRadius: 14))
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
            Text(label).font(.inter(12.5)).foregroundStyle(on ? .white : Color.ink)
                .frame(maxWidth: .infinity, minHeight: 30)
                .background(on ? Color.ink : .white, in: .capsule)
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
    let press: () -> Void

    var body: some View {
        Button(action: press) { Circle().fill(Color.ink).padding(7).overlay { Circle().strokeBorder(Color.ink, lineWidth: 2) }.frame(width: 76, height: 76) }
            .accessibilityLabel(label)
    }
}

struct ToastView: View {
    let text: String

    var body: some View {
        VStack {
            if !text.isEmpty {
                Text(text).font(.inter(13)).foregroundStyle(.white).multilineTextAlignment(.center)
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
            .overlay { RoundedRectangle(cornerRadius: 10).strokeBorder(typing ? Color.ink : Color(hex: 0xDADADA), lineWidth: 1.2) }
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
            .presentationBackground(.white)
    }
}

extension View {
    func inkField() -> some View { modifier(InkField()) }
    func fittedSheet() -> some View { modifier(FittedSheet()) }
}
