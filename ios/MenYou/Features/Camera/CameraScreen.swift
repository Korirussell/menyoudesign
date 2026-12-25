import SwiftUI

struct CameraScreen: View {
    @Environment(AppState.self) private var app
    @State private var camera = Camera(.back)
    @State private var step = Step.snap
    @State private var fixing: Shot?
    #if DEBUG
    @State private var watch = FreezeWatch()
    #endif
    private enum Step { case snap, off, cutting(UIImage), table(Serving), story(Serving) }

    var body: some View {
        ZStack {
            Color.paper.ignoresSafeArea()
            switch step {
            case .snap: snapping
            case .off: off
            case .cutting(let photo): cutting(photo)
            case .table(let serving): table(serving)
            case .story(let serving): TellStory(serving: serving) { step = .table(serving) }.transition(.move(edge: .trailing))
            }
            if let shot = fixing {
                FixCutOut(shot: shot) { fixed in
                    if let fixed { app.serving?.swap(for: fixed) }
                    fixing = nil
                }
                .transition(.move(edge: .bottom))
            }
            ToastView(text: app.toast)
        }
        .animation(.easeOut(duration: 0.25), value: fixing == nil)
        .task { await open() }
        .onDisappear { camera.stop() }
        #if DEBUG
        .onAppear { watch.start() }.onDisappear { watch.stop() }
        #endif
    }

    private func table(_ serving: Serving) -> some View {
        GeometryReader { space in
            let edges = space.safeAreaInsets
            SetTable(serving: serving, room: Room(size: CGSize(width: space.size.width, height: space.size.height + edges.top + edges.bottom), top: edges.top)) {
                app.serving = nil
                Task { await open() }
            } fix: { fixing = serving.shot } next: { withAnimation { step = .story(serving) } }
                .offset(y: -edges.top)
        }
        .ignoresSafeArea(.keyboard)
    }

    private var snapping: some View {
        VStack(spacing: 0) {
            HStack { Button { app.closeCamera() } label: { Icon.close.frame(width: 24, height: 24).frame(width: 44, height: 44).contentShape(.circle) }.accessibilityLabel("Back"); Spacer() }
                .buttonStyle(.plain).overlay { Text("Snap your dish").font(.archivo(17, 700)) }.padding(.horizontal, 14)
            ZStack {
                CameraView(camera: camera)
                VectorPath("M30 60V30H60M298 30H328V60M328 380V410H298M60 410H30V380", in: CameraView.window).stroke(.white, style: StrokeStyle(lineWidth: 2, lineCap: .round))
            }
            .frame(width: CameraView.window.width, height: CameraView.window.height).clipShape(.rect(cornerRadius: 28)).shrinksToFit(CameraView.window).padding(.top, 13)
            Text("Center the dish · we cut it out for you").font(.archivo(14)).opacity(0.7).padding(.top, 16)
            Spacer()
            Shutter(label: "Take photo", color: .white) { snap() }
            Spacer()
        }
        .foregroundStyle(.white).background(Color(hex: 0x111111).ignoresSafeArea())
    }

    private var off: some View {
        VStack(alignment: .leading, spacing: 12) {
            TopBar(title: "Snap your dish") { app.closeCamera() }
            Spacer()
            Group {
                BigTitle(words: "The camera is off")
                Text("Turn it on for MenYou in Settings to post a dish.").font(.archivo(16))
            }
            .padding(.horizontal, 18)
            Spacer()
            Button("Open Settings") { UIApplication.shared.open(URL(string: UIApplication.openSettingsURLString)!) }.buttonStyle(.main).padding(18)
        }
        .onCloth(app.feed.map { $0.cloth(of: $0.me) } ?? Cloth.plain)
    }

    private func cutting(_ photo: UIImage) -> some View {
        VStack(spacing: 24) {
            HStack { Button { Task { await open() } } label: { Icon.back.frame(width: 24, height: 24).frame(width: 44, height: 44).contentShape(.circle) }.accessibilityLabel("Back"); Spacer() }
                .buttonStyle(.plain).padding(.horizontal, 14)
            Image(uiImage: photo).resizable().scaledToFill().frame(width: CameraView.window.width, height: CameraView.window.height)
                .overlay { ScanLine() }.clipShape(.rect(cornerRadius: 28)).shrinksToFit(CameraView.window).padding(.top, -11)
            Text("cutting it out").font(Font(Archivo.cut(24, weight: 900))).tracking(-1.2)
            Spacer()
        }
        .foregroundStyle(.white).background(Color(hex: 0x111111).ignoresSafeArea())
    }

    private func open() async {
        step = .snap
        #if DEBUG
        if let sample = app.kitchen as? SampleKitchen, sample.hasCamera { return }
        #endif
        CutOut.warmUp()
        if await !camera.start() { step = .off }
    }

    private func photo() async -> UIImage? {
        #if DEBUG
        if app.kitchen is SampleKitchen, !Camera.sticks { return SampleKitchen.photo }
        #endif
        guard let raw = await camera.snap() else { return nil }
        return await CutOut.framed(raw)
    }

    private func cutOut(_ photo: UIImage) async -> Shot {
        #if DEBUG
        if app.kitchen is SampleKitchen { return await SampleKitchen.cut(photo) }
        #endif
        return await CutOut.make(from: photo)
    }

    private func snap() {
        app.busyWith("Hold still, one second") {
            guard let photo = await photo() else { return app.say("The camera's still opening. Try again in a second") }
            camera.stop()
            step = .cutting(photo)
            let shot = await cutOut(photo)
            guard case .cutting = step else { return }
            let serving = Serving(shot)
            app.serving = serving
            withAnimation { step = .table(serving) }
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
