import SwiftUI

struct SetTable: View {
    enum Adding: String, Identifiable { case price, receipt, place, photo; var id: Self { self } }

    @Environment(AppState.self) private var app
    @Bindable var serving: Serving
    let room: Room
    let back: () -> Void
    let fix: () -> Void
    let next: () -> Void
    @State private var adding: Adding?
    @State private var snapping: Setting.Kind?
    @State private var read = Receipt()
    @State private var caption = ""
    @State private var picked: Setting.Kind?
    @State private var lifted = 0.0
    @State private var hinted = false
    @FocusState private var naming: Bool

    var body: some View {
        ZStack(alignment: .topLeading) {
            Cloth(color: app.feed.map { $0.cloth(of: $0.me) } ?? Cloth.plain).onTapGesture { naming = false; picked = nil }
            Group {
                PlateSwiper(serving: serving, room: room)
                ForEach(serving.setting) { thing in
                    LaidThing(thing: thing, picture: serving.pictures[thing.kind], room: room, picked: picked == thing.kind) { picked = $0 ? thing.kind : nil } move: { serving.move(thing.kind, to: $0, $1) } off: { take(thing.kind) }
                }
                name.padding(.leading, Room.side).padding(.bottom, Room.nameUp).frame(maxHeight: .infinity, alignment: .bottom)
            }
            .offset(y: -lifted)
            top.padding(.top, room.top + 4)
            if !naming { foot.padding(.horizontal, 16).padding(.bottom, 30).frame(maxHeight: .infinity, alignment: .bottom).transition(.opacity) }
        }
        .frame(width: room.size.width, height: room.size.height)
        .onReceive(NotificationCenter.default.publisher(for: UIResponder.keyboardWillChangeFrameNotification)) { news in
            guard let keys = news.userInfo?[UIResponder.keyboardFrameEndUserInfoKey] as? CGRect else { return }
            let covered = room.size.height - keys.minY
            withAnimation(.easeOut(duration: 0.25)) { lifted = naming && covered > 0 ? max(0, covered - Room.nameUp + 16) : 0 }
        }
        .overlay {
            if let adding { TableSheet(close: { self.adding = nil }) { sheet(for: adding) }.id(adding) }
        }
        .overlay { if let kind = snapping { SnapThing(kind: kind, top: room.top) { snapping = nil; if let photo = $0 { bring(kind, photo) } } } }
    }

    private var top: some View {
        HStack(spacing: 8) {
            Button(action: back) { Icon.back.frame(width: 24, height: 24).frame(width: 44, height: 44).contentShape(.circle) }.accessibilityLabel("Back")
            Spacer(minLength: 0)
            Text(serving.shot.cutout == nil ? "Couldn't cut it out, so it's the photo" : "\(serving.plate.name) · swipe to change").font(.archivo(14)).opacity(0.8).lineLimit(2).multilineTextAlignment(.center)
            Spacer(minLength: 0)
            Button(action: fix) { Text(serving.shot.cutout == nil ? "Cut it out" : "Fix cut-out").font(.archivo(14, 700)).padding(.horizontal, 12).frame(minHeight: 44).background(Color.paper.opacity(0.6), in: .capsule).contentShape(.capsule) }
        }
        .buttonStyle(.plain).padding(.horizontal, 14).opacity(naming ? 0 : 1)
    }

    private var name: some View {
        let size = serving.name.count > 24 ? 45.0 : 56, showing = naming || serving.name.isEmpty
        return ZStack(alignment: .bottomLeading) {
            if !showing { GiantName(name: serving.name, width: room.nameWide).accessibilityHidden(true).allowsHitTesting(false) }
            TextField("What is it?", text: $serving.name, prompt: Text("what is it?").foregroundStyle(Color.ink.opacity(0.34)), axis: .vertical)
                .font(Font(Archivo.giant(size))).tracking(size * -0.058).textInputAutocapitalization(.never).lineLimit(2).focused($naming).submitLabel(.done)
                .foregroundStyle(showing ? Color.ink : .clear).tint(.tomato)
                .onChange(of: serving.name) { _, now in
                    if now.contains(where: \.isNewline) { naming = false }
                    serving.name = now.filter { !$0.isNewline }.fitting(Serving.longestName)
                }
                .accessibilityLabel("Dish name")
        }
        .frame(width: room.nameWide, alignment: .leading).dynamicTypeSize(.large)
    }

    private var foot: some View {
        VStack(spacing: 18) {
            HStack(spacing: 8) {
                add(.drink, "Drink", .cup) { snapping = .drink }
                add(.receipt, "Price", .bill) { adding = .price }
                add(.place, "Place", .pin) { adding = .place }
                add(.photo, "Photo", .picture) { caption = Date.now.formatted(.dateTime.month(.abbreviated).day()).lowercased(); adding = .photo }
            }
            Button(action: next) { Text("Next").font(.archivo(18, 800)).foregroundStyle(.white).frame(maxWidth: .infinity, minHeight: 56).background(Color.tomato, in: .capsule).contentShape(.capsule) }
        }
        .buttonStyle(.plain)
    }

    private func add(_ kind: Setting.Kind, _ label: String, _ icon: Icon, _ tap: @escaping () -> Void) -> some View {
        let on = serving.has(kind)
        return Button { naming = false; picked = nil; tap() } label: {
            VStack(spacing: 2) { icon.frame(width: 25, height: 25); Text(label).font(.archivo(14, 600)) }
                .foregroundStyle(on ? .paper : Color.ink).frame(maxWidth: .infinity, minHeight: 66)
                .background(on ? Color.ink : .paper.opacity(0.6), in: .rect(cornerRadius: 20)).contentShape(.rect)
        }
        .accessibilityLabel("Add \(label.lowercased())").accessibilityAddTraits(on ? .isSelected : [])
    }

    @ViewBuilder private func sheet(for adding: Adding) -> some View {
        switch adding {
        case .price: AskSheet(title: "how much was it?", hint: "$14", longest: Serving.longestTotal, other: "Snap the receipt instead", keys: .numbersAndPunctuation) { lay(Receipt(total: $0)) } instead: { self.adding = nil; snapping = .receipt }
        case .receipt: CheckReceipt(receipt: read) { lay($0) }
        case .place: AskSheet(title: "where's it from?", hint: "type the place", longest: Serving.longestPlace, other: "It's homemade") { put(.place, name: $0) } instead: { put(.place, name: Setting.homemade) }
        case .photo: TapePhoto(caption: $caption) { self.adding = nil; snapping = .photo } picked: { photo in self.adding = nil; bring(.photo, photo) }
        }
    }

    private func put(_ kind: Setting.Kind, name: String) { laid(kind) { $0.name = name } }

    private func lay(_ receipt: Receipt) {
        laid(.receipt) {
            $0.total = String(Receipt.written(receipt.total).prefix(Serving.longestTotal))
            $0.from = receipt.from.isEmpty ? nil : receipt.from
        }
    }

    private func laid(_ kind: Setting.Kind, picture: UIImage? = nil, _ write: (inout Setting) -> Void) {
        adding = nil
        withAnimation(.spring(duration: 0.4, bounce: 0.4)) { serving.put(kind, picture: picture, write) }
        if !hinted { hinted = true; app.say("Drag it wherever you like") }
    }

    private func take(_ kind: Setting.Kind) {
        picked = nil
        withAnimation(.easeIn(duration: 0.15)) { serving.take(kind) }
    }

    private func bring(_ kind: Setting.Kind, _ photo: UIImage) {
        app.busyWith("One second") {
            switch kind {
            case .drink:
                guard let cup = await CutOut.snug(photo, in: app.kitchen) else { return app.say("Couldn't cut that out. Try again a bit closer") }
                laid(.drink, picture: cup) { _ in }
            case .receipt:
                read = await Receipt.read(photo)
                adding = .receipt
            case .photo:
                let small = await Serving.shrunk(photo)
                laid(.photo, picture: small) { $0.caption = caption }
            case .place: break
            }
        }
    }
}

private struct PlateSwiper: View {
    @Bindable var serving: Serving
    let room: Room

    var body: some View {
        let shot = serving.shot, plates = shot.cutout == nil ? [PlateStyle.photo] : PlateStyle.allCases
        TabView(selection: $serving.plate) {
            ForEach(plates, id: \.self) { plate in
                ServedPlate(picture: plate == .photo ? shot.photo : shot.cutout, plate: plate)
                    .scaleEffect(room.unit * (serving.setting.isEmpty ? 1.02 : PlateStage.withThings)).animation(.easeInOut(duration: 0.3), value: serving.setting.isEmpty).tag(plate)
            }
        }
        .tabViewStyle(.page(indexDisplayMode: .never))
        .frame(width: room.size.width, height: PlateStage.size.height * room.unit).position(room.middle)
        .sensoryFeedback(.selection, trigger: serving.plate)
        .accessibilityElement().accessibilityLabel("Your dish").accessibilityValue(serving.plate.name)
        .accessibilityAdjustableAction { way in
            guard let now = plates.firstIndex(of: serving.plate) else { return }
            serving.plate = plates[max(0, min(plates.count - 1, now + (way == .increment ? 1 : -1)))]
        }
    }
}

struct ServedPlate: View {
    let picture: UIImage?
    let plate: PlateStyle

    var body: some View {
        let size = plate == .photo ? Food.photoSize : Food.cutSize
        ZStack {
            if let made = PlateStage.picture(of: plate) { Image(decorative: made.image, scale: 1).resizable().frame(width: made.size.width, height: made.size.height) }
            if let picture { Image(uiImage: picture).resizable().aspectRatio(contentMode: plate == .photo ? .fill : .fit).frame(width: size.width, height: size.height).clipShape(.rect(cornerRadius: plate == .photo ? 10 : 0)) }
        }
    }
}

private struct LaidThing: View {
    let thing: Setting
    let picture: UIImage?
    let room: Room
    let picked: Bool
    let pick: (Bool) -> Void
    let move: (Double, Double) -> Void
    let off: () -> Void
    @State private var from: CGPoint?
    private static let stillness = 5.0

    var body: some View {
        let view = TableThing(thing: thing, picture: picture), held = from != nil, wide = TableThing.plateWidth * room.unit
        view.compositingGroup().shadow(color: Color(hex: 0x280F00).opacity(0.25), radius: held ? 5 : 1.5, y: held ? 9 : 4)
            .overlay(alignment: .topTrailing) {
                if picked {
                    Button(action: off) { Icon.close.frame(width: 16, height: 16).foregroundStyle(.white).frame(width: 28, height: 28).background(Color.pen, in: .circle).padding(8).contentShape(.circle) }
                        .buttonStyle(.plain).offset(x: 16, y: -18).accessibilityLabel("Take it off")
                }
            }
            .contentShape(.rect)
            .onTapGesture { picked ? off() : pick(true) }
            .highPriorityGesture(DragGesture(minimumDistance: Self.stillness, coordinateSpace: .global)
                .onChanged { drag in
                    let start = from ?? CGPoint(x: thing.x, y: thing.y)
                    if from == nil { from = start }
                    move(start.x + drag.translation.width / wide, start.y + drag.translation.height / wide)
                }
                .onEnded { _ in from = nil })
            .rotationEffect(.degrees(held ? 0 : thing.turn)).scaleEffect(room.unit * (held ? 1.1 : 1)).animation(.easeOut(duration: 0.15), value: held)
            .position(room.spot(thing)).zIndex(held || picked ? 1 : 0)
            .transition(.scale(scale: 1.5).combined(with: .opacity))
            .accessibilityElement(children: .contain).accessibilityLabel("Your \(view.name)").accessibilityHint("Drag to move it, tap to take it off")
            .accessibilityIdentifier("laid \(thing.kind.rawValue)")
            .accessibilityAction(named: "Take it off", off)
    }
}
