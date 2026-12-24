import SwiftUI

struct WholeTable: View {
    @Environment(AppState.self) private var app
    @Environment(\.accessibilityReduceMotion) private var still
    @Environment(\.colorScheme) private var scheme
    static let pinched = 0.82, spread = 1.2
    private static let plateAt = CGPoint(x: 195, y: 338), zoomTime = 0.46, cloth = "whole table"

    private final class Spots { var plates: [String: CGPoint] = [:] }
    let open: Bool
    let dishes: [Dish]
    let front: String?
    let room: Room
    let pick: (String) -> Void
    @State private var spots = Spots()
    @State private var near = true
    @State private var ready = false
    @State private var target = CGPoint.zero
    @State private var leaving = false

    private var half: Double { 0.5 * room.across }
    private var zoom: Double { near ? 2 * room.unit / room.across : 1 }

    var body: some View {
        ScrollViewReader { reader in
            ScrollView {
                LazyVGrid(columns: [GridItem(.fixed(room.size.width / 2), spacing: 0), GridItem(.fixed(room.size.width / 2), spacing: 0)], spacing: 0) {
                    ForEach(dishes) { dish in
                        Button { hide(dish.id) } label: { place(dish) }.buttonStyle(.plain)
                            .accessibilityLabel("\(dish.name), by \(app.name(of: dish.who))")
                            .onGeometryChange(for: CGPoint.self) { box in
                                let frame = box.frame(in: .named(Self.cloth))
                                return CGPoint(x: frame.minX + Self.plateAt.x * half, y: frame.minY + (Self.plateAt.y - PlaceSetting.sky) * half)
                            } action: { spots.plates[dish.id] = $0 }
                    }
                }
                .padding(.top, room.top + 51).padding(.bottom, 118)
            }
            .scrollIndicators(.hidden)
            .coordinateSpace(.named(Self.cloth))
            .onChange(of: open, initial: true) {
                guard open else { return put() }
                let dish = front ?? dishes.first?.id
                reader.scrollTo(dish, anchor: .center)
                DispatchQueue.main.async {
                    target = dish.flatMap { spots.plates[$0] } ?? room.middle
                    ready = true
                    withAnimation(still ? nil : .timingCurve(0.3, 0.9, 0.25, 1, duration: Self.zoomTime)) { near = false }
                }
            }
        }
        .background(Color.paper)
        .scaleEffect(zoom, anchor: .topLeading)
        .offset(x: near ? room.middle.x - target.x * zoom : 0, y: near ? room.middle.y - target.y * zoom : 0)
        .opacity(ready && !(leaving && near) ? 1 : 0)
        .allowsHitTesting(open)
        .accessibilityHidden(!open)
        .simultaneousGesture(MagnifyGesture().onChanged { if $0.magnification > Self.spread { hide(closest(to: $0.startLocation)) } })
        .onChange(of: app.leavingTable) { if app.leavingTable { hide(closest(to: room.middle)) } }
        .accessibilityAction(.escape) { hide(closest(to: room.middle)) }
    }

    private func put() { (near, ready, leaving) = (true, false, false) }

    private func closest(to spot: CGPoint) -> String? {
        spots.plates.min { hypot($0.value.x - spot.x, $0.value.y - spot.y) < hypot($1.value.x - spot.x, $1.value.y - spot.y) }?.key
    }

    private func hide(_ dish: String?) {
        app.leavingTable = false
        guard !leaving, ready, let dish else { return }
        pick(dish)
        target = spots.plates[dish] ?? room.middle
        withAnimation(still ? nil : .timingCurve(0.3, 0.9, 0.25, 1, duration: Self.zoomTime)) { near = true } completion: { app.wholeTable = false }
        withAnimation(.linear(duration: 0.14).delay(still ? 0 : 0.32)) { leaving = true }
    }

    @ViewBuilder private func place(_ dish: Dish) -> some View {
        if let picture = app.platePictures.tile(of: dish, app: app, dark: scheme == .dark) {
            Image(uiImage: picture).resizable().frame(width: room.size.width / 2, height: PlaceSetting.tall * room.across).contentShape(.rect)
        } else { PlaceSetting(dish: dish, room: room) }
    }
}

struct PlaceSetting: View {
    @Environment(AppState.self) private var app
    static let tall = 283.0, sky = 50.0
    let dish: Dish
    let room: Room

    var body: some View {
        let cloth = app.feed?.cloth(of: dish.who) ?? Cloth.plain, half = 0.5 * room.across
        Cloth(color: cloth)
            .overlay(alignment: .topLeading) {
                MiniDish(dish: dish, cloth: cloth).frame(width: TableSize.width, height: TableSize.height, alignment: .topLeading)
                    .scaleEffect(half, anchor: .topLeading).offset(y: -Self.sky * room.across)
                    .frame(width: 0, height: 0, alignment: .topLeading)
            }
            .frame(width: room.size.width / 2, height: Self.tall * room.across).clipped().contentShape(.rect)
    }
}

private struct MiniDish: View {
    @Environment(AppState.self) private var app
    @Environment(\.colorScheme) private var scheme
    let dish: Dish
    let cloth: UInt32
    private static let room = Room(size: CGSize(width: TableSize.width, height: TableSize.height), top: 47), middle = CGPoint(x: 195, y: 338), nameAt = 548.0

    var body: some View {
        ZStack(alignment: .topLeading) {
            Color.clear
            ForEach(app.platePictures.pictures[dish.id]?.stains ?? [], id: \.stain) { mess in
                Image(uiImage: mess.picture).position(mess.stain.spot(in: Self.room, above: min(Self.nameAt, Self.room.nameTop(of: dish))))
            }
            layer(app.platePictures.pictures[dish.id]?.plate)
            ForEach(dish.setting) { thing in
                TableThing(thing: thing, picture: thing.photo.flatMap { app.pantry.images[$0] })
                    .rotationEffect(.degrees(thing.turn)).position(x: Self.middle.x + thing.x * TableThing.plateWidth, y: Self.middle.y + thing.y * TableThing.plateWidth)
            }
            layer(app.platePictures.pictures[dish.id]?.heads)
            HStack(spacing: 12) {
                ChefHead(face: app.face(dish.who), size: 58).rotationEffect(.degrees(-4))
                Text(dish.clock).font(Font(Archivo.cut(26, weight: 600))).opacity(0.75).fixedSize()
            }
            .offset(x: 10, y: 122)
            GiantName(name: dish.name, width: 360).offset(x: 18, y: Self.nameAt)
        }
        .dynamicTypeSize(.large)
    }

    private func layer(_ picture: UIImage?) -> some View {
        Image(uiImage: picture ?? UIImage()).resizable().frame(width: PlateStage.size.width, height: PlateStage.size.height)
            .scaleEffect(dish.setting.isEmpty ? 1.02 : PlateStage.withThings).position(x: Self.middle.x, y: Self.middle.y + PlateStage.size.height / 2 - PlateStage.middle.y)
    }
}
