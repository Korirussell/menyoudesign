import SwiftUI

extension AppState {
    func garnish(_ dish: Dish, with stickers: [Sticker], then finish: @escaping () -> Void) {
        busyWith {
            try await self.kitchen.ask("garnish", ["dish": dish.id, "stickers": stickers.map { ["id": $0.id, "x": $0.x, "y": $0.y, "turn": $0.turn] as [String: Any] }])
            if let i = self.feed?.dishes.firstIndex(where: { $0.id == dish.id }) { self.feed?.dishes[i].stickers = stickers }
            finish()
        }
    }
}

struct StickerSheet: View {
    @Environment(AppState.self) private var app
    @Environment(\.dismiss) private var dismiss
    let dish: Dish
    @State private var stickers: [Sticker]
    @State private var dragging: (id: String, from: CGPoint)?
    private static let most = 5
    private static let spots = [(24.0, 22.0), (284, 30), (40, 214), (268, 206), (150, 226)]

    init(dish: Dish) {
        self.dish = dish
        _stickers = State(initialValue: dish.stickers ?? [])
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack(alignment: .firstTextBaseline) {
                SheetTitle(words: "Stickers")
                Text("\(stickers.count) of \(Self.most)").font(.archivo(15, 600)).foregroundStyle(Color.soft)
            }
            stage
            Text("Drag to move · tap one to take it off").font(.archivo(14)).foregroundStyle(Color.soft).frame(maxWidth: .infinity)
            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 8), count: 6), spacing: 8) {
                ForEach(Sticker.all, id: \.self) { id in
                    Button { add(id) } label: {
                        Image("sticker-" + id).resizable().scaledToFit().padding(8).frame(height: 52).frame(maxWidth: .infinity).background(Color.tray, in: .rect(cornerRadius: 16))
                    }
                    .accessibilityLabel("Add \(id)").opacity(stickers.contains { $0.id == id } ? 0.35 : 1)
                }
            }
            Button(app.busy ? "Saving…" : "Done") { app.garnish(dish, with: stickers) { dismiss() } }.buttonStyle(.main)
        }
    }

    private var stage: some View {
        Color.clear.aspectRatio(DishPicture.size.width / DishPicture.size.height, contentMode: .fit)
            .overlay {
                GeometryReader { space in
                    ZStack(alignment: .topLeading) {
                        DishPicture(image: app.pantry.images[dish.photo], plate: dish.plateStyle)
                        ForEach(stickers) { sticker in
                            StickerView(sticker: sticker)
                                .highPriorityGesture(drag(sticker))
                                .onTapGesture { withAnimation { stickers.removeAll { $0.id == sticker.id } } }
                                .accessibilityElement().accessibilityLabel("\(sticker.id) sticker").accessibilityAddTraits(.isButton)
                        }
                    }
                    .frame(width: DishPicture.size.width, height: DishPicture.size.height)
                    .coordinateSpace(.named("plate"))
                    .scaleEffect(space.size.width / DishPicture.size.width, anchor: .topLeading)
                }
            }
            .background { Cloth(color: app.feed?.cloth(of: dish.who) ?? Cloth.plain) }.clipShape(.rect(cornerRadius: 28))
    }

    private func add(_ id: String) {
        if stickers.contains(where: { $0.id == id }) { return stickers.removeAll { $0.id == id } }
        guard stickers.count < Self.most else { return app.say("Up to 5 stickers") }
        let spot = Self.spots.first { spot in !stickers.contains { hypot($0.x - spot.0, $0.y - spot.1) < Sticker.size } } ?? Self.spots[4]
        withAnimation(.spring(duration: 0.3, bounce: 0.5)) { stickers.append(Sticker(id: id, x: spot.0, y: spot.1, turn: Double(Int.random(in: -15...15)))) }
    }

    private func drag(_ sticker: Sticker) -> some Gesture {
        DragGesture(minimumDistance: 4, coordinateSpace: .named("plate"))
            .onChanged { move in
                guard let i = stickers.firstIndex(where: { $0.id == sticker.id }) else { return }
                if dragging?.id != sticker.id { dragging = (sticker.id, CGPoint(x: stickers[i].x, y: stickers[i].y)) }
                guard let from = dragging?.from else { return }
                stickers[i].x = min(max(from.x + move.translation.width, 0), DishPicture.size.width - Sticker.size)
                stickers[i].y = min(max(from.y + move.translation.height, 0), DishPicture.size.height - Sticker.size)
            }
            .onEnded { _ in dragging = nil }
    }
}
