import SwiftUI

extension AppState {
    func openCamera() {
        hush()
        cameraOpen = true
    }

    var lastSource: FoodSource {
        guard let feed, !feed.cookingOnly else { return .cooked }
        return feed.dishes.first { $0.who == feed.me }?.source ?? .cooked
    }
}

struct CameraScreen: View {
    @Environment(AppState.self) private var app
    @State private var camera = Camera(.back)
    @State private var step = Step.snap
    @State private var name = ""
    @State private var source = FoodSource.cooked
    @State private var plated = true
    private enum Step { case snap, off, cutting(UIImage), ready(Shot), done(Shot) }
    private static let longestName = 40

    var body: some View {
        ZStack {
            Color.white.ignoresSafeArea()
            VStack(spacing: 0) {
                switch step {
                case .snap: snapping
                case .off: off
                case .cutting(let photo): cutting(photo)
                case .ready(let shot): ready(shot)
                case .done(let shot): done(shot)
                }
            }
            ToastView(text: app.toast)
        }
        .task { source = app.lastSource; await open() }
        .onDisappear { camera.stop() }
    }

    private var snapping: some View {
        VStack(spacing: 0) {
            TopBar(title: "Snap your dish") { app.cameraOpen = false }
            ZStack {
                CameraView(camera: camera)
                VectorPath("M30 60V30H60M298 30H328V60M328 380V410H298M60 410H30V380", in: CameraView.window).stroke(.white, lineWidth: 2)
            }
            .frame(width: CameraView.window.width, height: CameraView.window.height).clipShape(.rect(cornerRadius: 4)).padding(.top, 13)
            Text("Center the dish · we cut it out for you").font(.inter(12.5)).foregroundStyle(Color.quiet).padding(.top, 16)
            Spacer()
            Shutter(label: "Take photo") { snap() }.disabled(app.busy)
            Spacer()
        }
    }

    private var off: some View {
        VStack(spacing: 10) {
            TopBar(title: "Snap your dish") { app.cameraOpen = false }
            Spacer()
            Text("The camera is off").font(.inter(20, .medium))
            Text("Turn it on for MenYou in Settings to post a dish.").font(.inter(13)).foregroundStyle(Color.quiet)
            Spacer()
            Button("Open Settings") { UIApplication.shared.open(URL(string: UIApplication.openSettingsURLString)!) }.buttonStyle(.ink).padding(18)
        }
    }

    private func cutting(_ photo: UIImage) -> some View {
        VStack(spacing: 30) {
            TopBar(title: "Cutting it out") { Task { await open() } }
            Image(uiImage: photo).resizable().scaledToFill().frame(width: CameraView.window.width, height: CameraView.window.height)
                .overlay { ScanLine() }.clipShape(.rect(cornerRadius: 4)).padding(.top, -17)
            Text("cutting it out…").font(.hand(28)).foregroundStyle(Color.quiet)
            Spacer()
        }
    }

    private func ready(_ shot: Shot) -> some View {
        VStack(spacing: 0) {
            TopBar(title: "Looks good?") { Task { await open() } }
            ScrollViewReader { reader in ScrollView {
                VStack(alignment: .leading, spacing: 12) {
                    DishPicture(image: plated ? shot.cutout : shot.photo, cutout: plated).clipShape(.rect(cornerRadius: 4)).frame(maxWidth: .infinity)
                    if shot.cutout != nil {
                        HStack(spacing: 6) {
                            Chip(label: "Plate", on: plated) { plated = true }
                            Chip(label: "Photo", on: !plated) { plated = false }
                        }
                    }
                    TextField("What is it?", text: $name).inkField().font(.inter(17, .medium)).accessibilityLabel("Dish name").id("name")
                        .onChange(of: name) { _, now in name = String(now.prefix(Self.longestName)) }
                    if app.feed?.cookingOnly != true {
                        HStack(spacing: 6) { ForEach(FoodSource.allCases, id: \.self) { kind in Chip(label: kind.name, on: source == kind) { source = kind } } }
                    }
                    Text(source.hint).font(.inter(11.5)).foregroundStyle(Color.quiet)
                }
                .padding(.horizontal, 16).padding(.top, 10)
            }
            .scrollDismissesKeyboard(.interactively)
            .onReceive(NotificationCenter.default.publisher(for: UIResponder.keyboardDidShowNotification)) { _ in withAnimation { reader.scrollTo("name", anchor: .bottom) } }
            }
            Button(app.busy ? "Posting…" : "Post it") { post(shot) }.buttonStyle(.ink).disabled(app.busy).padding(.horizontal, 18).padding(.vertical, 12)
                .overlay(alignment: .top) { Color.line.frame(height: 1) }
        }
    }

    private func done(_ shot: Shot) -> some View {
        let friends = app.feed?.members.filter { $0.id != app.feed?.me } ?? []
        return ZStack(alignment: .top) {
            Image("confetti").resizable().scaledToFit()
            VStack(spacing: 0) {
                Text("on the menu!").font(.hand(32)).padding(.top, 60)
                StickChef(face: app.face(app.feed?.me ?? ""), size: 92, pose: .carry).padding(.top, 40)
                    .overlay(alignment: .bottomTrailing) {
                        if let cut = shot.cutout { Image(uiImage: cut).resizable().frame(width: 70, height: 70).offset(x: 52, y: -36) }
                    }
                Text(friends.isEmpty ? "Your first dish is up" : "Now on \(friends.count) friend\(friends.count == 1 ? "'s feed" : "s' feeds")").font(.inter(22, .medium)).padding(.top, 18)
                Text(friends.isEmpty ? "Invite a friend and it lands on their feed." : "Watch who takes the first bite.").font(.inter(13)).foregroundStyle(Color.quiet).padding(.top, 6)
                HStack(spacing: -6) { ForEach(friends) { ChefHead(face: app.face($0.id), size: 34) } }.padding(.top, 34)
                Spacer()
                Button("Back to feed") {
                    app.cameraOpen = false
                    app.tab = .feed
                    app.offerPush()
                }
                .buttonStyle(.ink).padding(18)
            }
        }
    }

    private func open() async {
        step = .snap
        #if DEBUG
        if app.kitchen is SampleKitchen { return }
        #endif
        if await !camera.start() { step = .off }
    }

    private func photo() async -> UIImage? {
        #if DEBUG
        if app.kitchen is SampleKitchen { return SampleKitchen.photo }
        #endif
        return await camera.snap()
    }

    private func snap() {
        app.busyWith {
            guard let photo = await photo() else { return app.say("The camera's still opening. Try again in a second") }
            camera.stop()
            step = .cutting(photo)
            let shot = await CutOut.make(from: photo)
            guard case .cutting = step else { return }
            plated = shot.cutout != nil
            withAnimation { step = .ready(shot) }
        }
    }

    private func post(_ shot: Shot) {
        app.busyWith {
            let cut = plated ? shot.cutout?.pngData() : nil
            guard let data = cut ?? shot.photo.jpegData(compressionQuality: 0.8) else { return }
            let file = Upload(name: "photo", type: cut == nil ? "image/jpeg" : "image/png", data: data)
            try await app.kitchen.ask("post", ["name": name.trimmingCharacters(in: .whitespaces), "source": source.rawValue], files: [file])
            withAnimation { step = .done(shot) }
            await app.refreshQuietly()
        }
    }
}

private struct ScanLine: View {
    @State private var down = false

    var body: some View {
        GeometryReader { space in
            Color.white.frame(height: 2).shadow(color: .white, radius: 6).shadow(color: .white, radius: 3).offset(y: down ? space.size.height : 0)
        }
        .onAppear { withAnimation(.easeInOut(duration: 1.4).repeatForever(autoreverses: true)) { down = true } }
    }
}
