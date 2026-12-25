import SwiftUI

struct Pill: ButtonStyle {
    var hot = false

    func makeBody(configuration: Configuration) -> some View {
        configuration.label.font(.archivo(16, 700)).lineLimit(1).fixedSize().foregroundStyle(hot ? .white : Color.ink)
            .padding(.horizontal, 17).frame(minHeight: 44).background(hot ? Color.tomato : .paper.opacity(0.72), in: .capsule).contentShape(.capsule)
            .opacity(configuration.isPressed ? 0.7 : 1)
    }
}

struct PersonRow<Buttons: View>: View {
    @Environment(AppState.self) private var app
    let person: Person
    var words: String?
    @ViewBuilder let buttons: Buttons

    var body: some View {
        HStack(spacing: 6) {
            ChefHead(face: app.face(of: person), size: 48).padding(.top, 14)
            VStack(alignment: .leading, spacing: 1) {
                Text(person.name).font(.archivo(19, 800)).tracking(-0.6).lineLimit(1)
                Text(words ?? person.about).font(.archivo(14)).lineLimit(2)
            }
            .padding(.leading, 6).frame(maxWidth: .infinity, alignment: .leading).accessibilityElement(children: .combine)
            buttons
        }
        .frame(minHeight: 70)
        .background { RoundedRectangle(cornerRadius: 22).fill(.paper.opacity(app.pointedAt == person.id ? 0.7 : 0)).padding(.horizontal, -10) }
    }
}

struct StandingButton: View {
    @Environment(AppState.self) private var app
    let person: Person

    var body: some View {
        switch app.contacts?.standing(of: person.id) ?? person.standing {
        case .friends: Text("Friends").font(.archivo(16, 700)).padding(.horizontal, 6)
        case .asked: Button("Asked") { app.letGo(person) }.buttonStyle(Pill()).accessibilityLabel("Take back asking \(person.name)")
        case .asks: Button("Say yes") { app.befriend(person) }.buttonStyle(Pill(hot: true)).accessibilityLabel("Say yes to \(person.name)")
        default: Button("Add") { app.befriend(person) }.buttonStyle(Pill()).accessibilityLabel("Add \(person.name)")
        }
    }
}

struct PersonMenu: View {
    @Environment(AppState.self) private var app
    let person: Person
    @State private var asking = false

    private var isFriend: Bool { app.contacts?.standing(of: person.id) == .friends }

    var body: some View {
        Button { asking = true } label: { Image("icon-more").foregroundStyle(Color.quiet).frame(width: 40, height: 44).contentShape(.rect) }
            .buttonStyle(.plain).accessibilityLabel("Remove or block \(person.name)")
            .confirmationDialog("\(person.name) isn't told", isPresented: $asking, titleVisibility: .visible) {
                if isFriend { Button("Remove \(person.name)", role: .destructive) { app.letGo(person) } }
                Button("Block \(person.name)", role: .destructive) { app.block(person) }
                if isFriend { Button("Report \(person.name)", role: .destructive) { app.report(chef: person.id) } }
            }
    }
}

extension AppState {
    func face(of person: Person) -> Face { member(person.id) == nil ? .drawn(hat: person.hat ?? .classic) : face(person.id) }
}
