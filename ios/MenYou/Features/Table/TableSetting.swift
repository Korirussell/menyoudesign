import SwiftUI

struct TableSetting: View {
    @Environment(AppState.self) private var app
    let dish: Dish
    let room: Room
    let lift: (Setting) -> Void

    var body: some View {
        ForEach(dish.setting) { thing in
            let view = TableThing(thing: thing, picture: thing.photo.flatMap { app.pantry.images[$0] })
            Button { lift(thing) } label: { view.compositingGroup().shadow(color: Color(hex: 0x280F00).opacity(0.25), radius: 1.5, y: 4) }
                .buttonStyle(.plain)
                .accessibilityLabel("See the \(view.name) closer")
                .rotationEffect(.degrees(thing.turn)).scaleEffect(room.unit).position(room.spot(thing))
        }
    }
}

struct Closer: View {
    @Environment(AppState.self) private var app
    @Environment(\.accessibilityReduceMotion) private var still
    let dish: Dish
    let thing: Setting
    let room: Room
    let putBack: () -> Void
    @State private var up = false

    var body: some View {
        let view = TableThing(thing: thing, picture: thing.photo.flatMap { app.pantry.images[$0] }), from = room.spot(thing)
        let photo = thing.kind == .photo, middle = room.size.height * (photo ? 0.385 : 0.45), under = middle + TableThing.sizes[thing.kind]!.height / 2 * view.bigger * room.across
        ZStack {
            Color(hex: 0x1E0E06).opacity(up ? photo ? 0.8 : 0.66 : 0)
            view.scaleEffect(up ? view.bigger * room.across : room.unit).rotationEffect(.degrees(up ? 0 : thing.turn))
                .position(up ? CGPoint(x: room.size.width / 2, y: middle) : from)
            Color.clear.contentShape(.rect).onTapGesture(perform: lower)
                .accessibilityElement().accessibilityLabel(view.name).accessibilityHint("Tap to put it back").accessibilityAddTraits([.isButton, .isModal])
            if photo {
                VStack(spacing: 4) {
                    Text(app.feed?.isByFriends == true ? "Only people in your groups can see this photo" : "Only your group can see this photo").font(.archivo(15))
                    Button(mine ? "Take it off the table" : "Ask to take this photo down") {
                        lower()
                        mine ? app.delete(.photo(dish)) : app.report(.photo(dish))
                    }
                    .font(.archivo(15, 700)).underline().frame(minHeight: 44).buttonStyle(.plain)
                }
                .foregroundStyle(.white).opacity(up ? 1 : 0).position(x: room.size.width / 2, y: under + 46)
            }
        }
        .onAppear { withAnimation(still ? nil : .spring(duration: 0.32, bounce: 0.25)) { up = true } }
    }

    private var mine: Bool { dish.who == app.feed?.me }

    private func lower() { withAnimation(still ? nil : .easeOut(duration: 0.18)) { up = false } completion: { putBack() } }
}
