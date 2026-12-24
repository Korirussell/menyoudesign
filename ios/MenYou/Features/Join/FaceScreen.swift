import SwiftUI

struct FaceScreen: View {
    @Environment(AppState.self) private var app
    @State private var camera = Camera(.front)
    @State private var step = Step.closed
    @State private var flash = false
    @State private var first: Snap?
    @State private var misses = 0
    private enum Step { case closed, open, off, got }
    private struct Snap { let photo: UIImage, head: SnappedHead? }

    private var chef: Face { Face(closed: app.joining.closed, open: app.joining.open, hat: app.joining.hat) }

    var body: some View {
        VStack(spacing: 0) {
            TopBar(title: step == .got ? "That's your chef" : "Snap your face", note: step == .open ? "2 of 2" : step == .closed ? "1 of 2" : "") {
                camera.stop()
                app.leaveFace()
            }
            switch step {
            case .closed, .open: live
            case .off: off
            case .got: got
            }
        }
        .task { await open() }
        .onDisappear { camera.stop() }
    }

    private var live: some View {
        VStack(spacing: 14) {
            ZStack(alignment: .top) {
                CameraView(camera: camera)
                #if DEBUG
                if app.kitchen is SampleKitchen { Image(uiImage: SampleKitchen.selfie(open: step == .open)).resizable().scaledToFill().frame(width: CameraView.window.width, height: CameraView.window.height) }
                #endif
                FaceGuide().frame(width: CameraView.window.width, height: CameraView.window.height)
                Bubble(text: app.busy ? "cutting you out…" : step == .closed ? "mouth closed" : "now say ahh!", size: 15).padding(.top, 22)
                Color.white.opacity(flash ? 1 : 0).allowsHitTesting(false)
            }
            .frame(width: CameraView.window.width, height: CameraView.window.height)
            .clipShape(.rect(cornerRadius: 4)).shrinksToFit(CameraView.window)
            Text("Your whole head in the outline, hair and ears too.\nLive camera only, so every chef is really them.").font(.inter(12.5)).foregroundStyle(Color.quiet).multilineTextAlignment(.center).lineSpacing(4).fixedSize(horizontal: false, vertical: true)
            Spacer(minLength: 0)
            Shutter(label: step == .closed ? "Snap 1 of 2: mouth closed" : "Snap 2 of 2: mouth open") { snap() }
            Spacer(minLength: 0)
        }
        .padding(.top, 13)
    }

    private var off: some View {
        VStack(spacing: 10) {
            Spacer()
            ChefHead(face: .drawn(hat: app.joining.hat), size: 120)
            Text("The camera is off").font(.inter(20, .medium)).padding(.top, 14)
            Text("Turn it on for MenYou in Settings, or start with a drawn face and snap yours later.").font(.inter(13)).foregroundStyle(Color.quiet).multilineTextAlignment(.center).padding(.horizontal, 40)
            Spacer()
            Button("Open Settings") { UIApplication.shared.open(URL(string: UIApplication.openSettingsURLString)!) }.buttonStyle(.ink)
            Button("Use a drawn face for now") { keep(Face.drawn(hat: .classic).closed, Face.drawn(hat: .classic).open) }.buttonStyle(.quiet).padding(.bottom, 10)
        }
        .padding(.horizontal, 18)
    }

    private var got: some View {
        VStack(spacing: 0) {
            ZStack(alignment: .top) {
                Color.card
                Text("hello, chef").font(.hand(28)).foregroundStyle(Color.quiet).padding(.top, 14)
                ChefHead(face: chef, size: 168).padding(.top, 104)
            }
            .frame(height: 330).clipShape(.rect(cornerRadius: 4)).padding(.top, 13)
            HStack {
                Text("Pick a hat").font(.inter(13, .medium))
                Spacer()
                Text("change it anytime").font(.inter(11.5)).foregroundStyle(Color.faint)
            }
            .padding(.vertical, 12)
            HatPicker()
            Spacer()
            Button(app.joining.changingFace ? "Keep this face" : "That's my chef") { app.keepFace() }.buttonStyle(.ink)
            Button("Snap it again") { Task { await open() } }.buttonStyle(.quiet).padding(.vertical, 10)
        }
        .padding(.horizontal, 16)
    }

    private func open() async {
        step = .closed
        misses = 0
        #if DEBUG
        if let sample = app.kitchen as? SampleKitchen, sample.hasCamera { return }
        #endif
        if await !camera.start() { step = .off }
    }

    private func snap() {
        app.busyWith("Hold still, one second") {
            guard let photo = await photo() else { return app.say("The camera's still opening. Try again in a second") }
            flash = true
            withAnimation(.easeOut(duration: 0.3)) { flash = false }
            let head = await FaceCut.head(in: photo)
            #if targetEnvironment(simulator)
            if head == nil, app.kitchen is SampleKitchen {
                if step == .closed { return step = .open }
                return keep(UIImage(named: "sample-me-closed"), UIImage(named: "sample-me-open"))
            }
            #endif
            if head == nil, misses == 0 {
                misses += 1
                return app.say("Couldn't see your whole head. Face the light, fit it in the outline and snap again")
            }
            misses = 0
            guard step == .open, let first else {
                first = Snap(photo: photo, head: head)
                return step = .open
            }
            camera.stop()
            let chef = await FaceCut.stickers(closed: first.head, open: head)
            keep(chef?.closed ?? FaceCut.oval(from: first.photo), chef?.open ?? FaceCut.oval(from: photo))
        }
    }

    private func photo() async -> UIImage? {
        #if DEBUG
        if app.kitchen is SampleKitchen, !Camera.sticks { return SampleKitchen.selfie(open: step == .open) }
        #endif
        return await camera.snap()
    }

    private func keep(_ closed: UIImage?, _ open: UIImage?) {
        app.joining.closed = closed
        app.joining.open = open
        withAnimation(.spring(duration: 0.5, bounce: 0.4)) { step = .got }
    }
}

private struct HatPicker: View {
    @Environment(AppState.self) private var app

    var body: some View {
        HStack(spacing: 6) {
            ForEach(Hat.allCases, id: \.self) { hat in
                Button { app.joining.hat = hat } label: {
                    VStack(spacing: 4) {
                        HatView(color: hat.color).frame(width: 40, height: 36)
                        Text(hat.rawValue.capitalized).font(.inter(10)).lineLimit(1).minimumScaleFactor(0.8)
                    }
                    .padding(.top, 12).padding(.bottom, 8).frame(maxWidth: .infinity)
                    .overlay { RoundedRectangle(cornerRadius: 12).strokeBorder(app.joining.hat == hat ? Color.ink : Color.line, lineWidth: 1.2) }
                }
                .accessibilityLabel("\(hat.rawValue) hat")
            }
        }
    }
}

private struct FaceGuide: View {
    private static let head = VectorPath("M179 66C252 66 290 118 285 196C304 192 306 238 280 246C270 312 226 356 179 356C132 356 88 312 78 246C52 238 54 192 73 196C68 118 106 66 179 66Z", in: CameraView.window)

    var body: some View {
        let window = CGRect(origin: .zero, size: CameraView.window)
        ZStack {
            Path { $0.addRect(window); $0.addPath(Self.head.path(in: window)) }.fill(.paper.opacity(0.62), style: FillStyle(eoFill: true))
            Self.head.stroke(Color.ink, style: StrokeStyle(lineWidth: 1.6, dash: [7, 7]))
        }
        .allowsHitTesting(false)
    }
}

enum FaceCut {
    static let oval = CGRect(x: 79, y: 86, width: 200, height: 256)
    private static let page = CGSize(width: 300, height: 291), head = CGSize(width: 212, height: 271)

    private static let longest = 1600.0

    static func head(in photo: UIImage) async -> SnappedHead? {
        let scale = min(1, longest / max(photo.size.width, photo.size.height)), size = CGSize(width: (photo.size.width * scale).rounded(), height: (photo.size.height * scale).rounded())
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        let upright = UIGraphicsImageRenderer(size: size, format: format).image { _ in photo.draw(in: CGRect(origin: .zero, size: size)) }.cgImage
        return await Task.detached(priority: .userInitiated) { upright.flatMap(FaceSticker.find) }.value
    }

    static func stickers(closed: SnappedHead?, open: SnappedHead?) async -> (closed: UIImage, open: UIImage)? {
        guard let closed, let open else { return nil }
        return await Task.detached(priority: .userInitiated) {
            FaceSticker.pair(closed: closed, open: open).map { (UIImage(cgImage: $0.closed, scale: 2, orientation: .up), UIImage(cgImage: $0.open, scale: 2, orientation: .up)) }
        }.value
    }

    static func oval(from photo: UIImage) -> UIImage {
        let format = UIGraphicsImageRendererFormat()
        format.scale = 2
        return UIGraphicsImageRenderer(size: page, format: format).image { canvas in
            let spot = CGRect(x: (page.width - head.width) / 2, y: (page.height - head.height) / 2, width: head.width, height: head.height)
            UIColor(Color.pen).setFill()
            UIBezierPath(ovalIn: spot.insetBy(dx: -9, dy: -9)).fill()
            UIColor.white.setFill()
            UIBezierPath(ovalIn: spot.insetBy(dx: -7, dy: -7)).fill()
            UIBezierPath(ovalIn: spot).addClip()
            let grow = head.width / oval.width, window = CameraView.window, zoom = max(window.width / photo.size.width, window.height / photo.size.height)
            let shown = CGSize(width: photo.size.width * zoom, height: photo.size.height * zoom)
            let x = (window.width - shown.width) / 2 - oval.minX, y = (window.height - shown.height) / 2 - oval.minY
            photo.draw(in: CGRect(x: spot.minX + x * grow, y: spot.minY + y * grow, width: shown.width * grow, height: shown.height * grow))
        }
    }
}
