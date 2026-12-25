import CoreImage.CIFilterBuiltins
import SwiftUI

struct QRCode: View {
    let words: String

    var body: some View {
        if let picture = Self.draw(words) { Image(uiImage: picture).interpolation(.none).resizable().scaledToFit() }
    }

    static func draw(_ words: String) -> UIImage? {
        let maker = CIFilter.qrCodeGenerator()
        maker.message = Data(words.utf8)
        maker.correctionLevel = "H"
        return maker.outputImage.flatMap { CIContext().createCGImage($0, from: $0.extent) }.map { UIImage(cgImage: $0) }
    }
}

struct MyCodeScreen: View {
    static let cloth: UInt32 = 0xF4D888
    @Environment(AppState.self) private var app
    @State private var scan: FriendCode?
    @State private var link: FriendCode?
    private static let side = 248.0, early = 20.0, waits = Duration.seconds(5)

    var body: some View {
        let me = app.feed?.me ?? "", handle = "@" + (app.feed?.username ?? "")
        VStack(spacing: 0) {
            TopBar(title: "My code") { app.visit = nil }
            ScrollView {
                VStack(spacing: 0) {
                    VStack(spacing: 10) {
                        ZStack {
                            if let scan { QRCode(words: scan.link).accessibilityLabel("Your QR code") } else { ProgressView() }
                            Rectangle().fill(.white).frame(width: 62, height: 62).overlay { ChefHead(face: app.face(me), size: 48).offset(y: 6) }.opacity(scan == nil ? 0 : 1)
                        }
                        .frame(width: Self.side, height: Self.side)
                        Text(handle).font(.archivo(26, 900)).tracking(-1.2).lineLimit(1).minimumScaleFactor(0.6)
                    }
                    .foregroundStyle(Color.pen).padding(20).background(.white).compositingGroup().shadow(color: Color(hex: 0x280F00).opacity(0.18), radius: 10, y: 8).rotationEffect(.degrees(-1.4)).padding(.top, 20)
                    Text("A friend scans this and you're friends right away. It changes every 10 minutes.").font(.archivo(17, 600)).lineSpacing(3).frame(maxWidth: .infinity, alignment: .leading).padding(.top, 30).padding(.bottom, 20)
                    Button("Scan a friend's code") { app.visit = .scan }.buttonStyle(.main)
                    if let link {
                        if app.isMadeUp { Button("Send my code instead") { app.say("This code is made up. Don't send it to anybody") }.buttonStyle(.second).padding(.top, 10) } else {
                            ShareLink(item: "Eat with me on MenYou. Open Friends in the app and search \(handle), or type this code: \(link.spoken)") { Text("Send my code instead") }.buttonStyle(.second).padding(.top, 10)
                        }
                        Text(link.spoken).font(.archivo(24, 900)).tracking(1).textSelection(.enabled).accessibilityLabel("Your code to send, \(link.spoken)").padding(.top, 18)
                        Text("You say yes to each person who uses a code you sent, because messages get passed around.").font(.archivo(15)).lineSpacing(3).frame(maxWidth: .infinity, alignment: .leading).padding(.top, 8)
                        Button("Make the one I sent stop working") { renew() }.buttonStyle(.plain).font(.archivo(15, 700)).underline().frame(minHeight: 44)
                    }
                }
                .padding(.horizontal, 18).padding(.bottom, 30)
            }
            .scrollIndicators(.hidden)
        }
        .onCloth(Self.cloth)
        .task { await keepFresh() }
        .task { link = try? await app.friendCode("link") }
    }

    private func keepFresh() async {
        while !Task.isCancelled {
            do {
                let code = try await app.friendCode("scanCode")
                scan = code
                try await Task.sleep(for: .seconds(max(Self.early, (code.ends?.timeIntervalSinceNow ?? 600) - Self.early)))
            } catch {
                guard !Task.isCancelled else { return }
                app.say(error.localizedDescription)
                try? await Task.sleep(for: Self.waits)
            }
        }
    }

    private func renew() {
        app.busyWith {
            link = try await app.friendCode("link", fresh: true)
            app.say("Done · send the new one")
        }
    }
}
