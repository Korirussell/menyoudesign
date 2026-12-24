import SwiftUI

struct SnapThing: View {
    @Environment(AppState.self) private var app
    let kind: Setting.Kind
    let top: Double
    let done: (UIImage?) -> Void
    @State private var camera = Camera(.back)
    @State private var selfie = false
    @State private var off = false

    private var words: String {
        switch kind {
        case .drink: "Snap your drink"
        case .receipt: "Snap the receipt"
        default: "Snap your table"
        }
    }

    var body: some View {
        ZStack {
            Color(hex: 0x111111).ignoresSafeArea()
            VStack(spacing: 14) {
                HStack {
                    Button { leave(nil) } label: { Icon.close.frame(width: 24, height: 24).frame(width: 44, height: 44).contentShape(.circle) }.accessibilityLabel("Never mind")
                    Spacer()
                    if kind == .photo { Button { turn() } label: { Text(selfie ? "Back camera" : "Front camera").font(.archivo(15, 600)).frame(minHeight: 44).contentShape(.rect) } }
                }
                .overlay { Text(words).font(.archivo(17, 700)) }
                .padding(.horizontal, 14)
                if off {
                    Spacer()
                    Text("The camera is off. Turn it on for MenYou in Settings.").font(.archivo(16)).multilineTextAlignment(.center).padding(30)
                } else {
                    CameraView(camera: camera).id(selfie).frame(width: CameraView.window.width, height: CameraView.window.height).clipShape(.rect(cornerRadius: 28)).shrinksToFit(CameraView.window)
                    if kind == .receipt { Text("Read on your phone. The picture isn't kept or sent.").font(.archivo(14)).opacity(0.7) }
                }
                Spacer()
                if !off { Shutter(label: "Take the photo", color: .white) { snap() }.padding(.bottom, 64) }
            }
            .padding(.top, top)
            .foregroundStyle(.white).buttonStyle(.plain)
        }
        .task(id: selfie) { await open() }
        .onDisappear { camera.stop() }
    }

    private func open() async {
        #if DEBUG
        if app.kitchen is SampleKitchen { return }
        #endif
        off = await !camera.start()
    }

    private func turn() {
        camera.stop()
        camera = Camera(selfie ? .back : .front)
        selfie.toggle()
    }

    private func leave(_ photo: UIImage?) {
        camera.stop()
        done(photo)
    }

    private func snap() {
        #if DEBUG
        if app.kitchen is SampleKitchen { return leave(SampleKitchen.photo(of: kind)) }
        #endif
        Task {
            guard let raw = await camera.snap() else { return app.say("The camera's still opening. Try again in a second") }
            leave(await CutOut.framed(raw))
        }
    }
}
