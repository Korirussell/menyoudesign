import AVFoundation
import SwiftUI

struct RootView: View {
    @Environment(AppState.self) private var app
    @Environment(\.scenePhase) private var phase

    var body: some View {
        @Bindable var app = app
        ZStack {
            Color.paper.ignoresSafeArea()
            switch app.screen {
            case .opening: OpeningScreen()
            case .code: CodeScreen()
            case .agree: AgreeScreen()
            case .name: NameScreen()
            case .face: FaceScreen()
            case .home: HomeScreen()
            }
            if app.sheet == nil, let recording = app.recording { RecordingScreen(recording: recording).transition(.opacity) }
            if app.sheet == nil { ToastView(text: app.toast) }
        }
        .foregroundStyle(Color.ink)
        .font(.inter(15))
        .sheet(item: $app.sheet) { sheet in
            Group {
                switch sheet {
                case .review(let dish, let words): ReviewSheet(dish: dish, words: words)
                case .stickers(let dish): StickerSheet(dish: dish)
                case .comeback(let dish, let who): ComebackSheet(dish: dish, who: who)
                case .push: PushSheet()
                case .addWidget: AddWidgetSheet()
                case .leave: LeaveSheet()
                }
            }
            .environment(app)
            .foregroundStyle(Color.ink)
            .fittedSheet()
            .overlay { ToastView(text: app.toast) }
        }
        .fullScreenCover(isPresented: $app.cameraOpen) { CameraScreen().environment(app).dynamicTypeSize(.readable).foregroundStyle(Color.ink) }
        .dynamicTypeSize(.readable)
        .onChange(of: app.sheet?.id) { _, opened in if opened != nil { app.toast = "" } }
        .onChange(of: app.handsFull) { _, full in if !full { app.openTappedDish() } }
        .onReceive(NotificationCenter.default.publisher(for: AVAudioSession.interruptionNotification).receive(on: RunLoop.main)) { news in
            if news.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt == AVAudioSession.InterruptionType.began.rawValue { app.interrupted() }
        }
        .onChange(of: phase) { _, now in app.phaseChanged(to: now) }
    }
}

private struct OpeningScreen: View {
    var body: some View {
        Muncher(face: .drawn(hat: .classic), size: 72)
            .accessibilityElement().accessibilityLabel("Opening the kitchen")
    }
}

struct HomeScreen: View {
    @Environment(AppState.self) private var app

    var body: some View {
        VStack(spacing: 0) {
            Group { if app.tab == .feed { FeedScreen() } else { SettingsScreen() } }
                .overlay(alignment: .bottom) {
                    ZStack { if let outgoing = app.outgoing { UndoBar(outgoing: outgoing) } }
                        .animation(.easeOut(duration: 0.25), value: app.outgoing == nil)
                }
            TabBar()
        }
    }
}

private struct TabBar: View {
    @Environment(AppState.self) private var app

    var body: some View {
        HStack(alignment: .top) {
            tab(.feed, "Feed", "icon-feed")
            Button { app.openCamera() } label: {
                Image("icon-camera").resizable().frame(width: 26, height: 26).foregroundStyle(.paper)
                    .frame(width: 58, height: 58).background(Color.ink, in: .circle)
            }
            .accessibilityLabel("Post a dish")
            .offset(y: -16)
            .frame(maxWidth: .infinity)
            tab(.you, "You", "icon-you")
        }
        .padding(.top, 10)
        .frame(height: 56, alignment: .top)
        .background(alignment: .top) { Color.line.frame(height: 1) }
        .background { Color.paper.ignoresSafeArea() }
    }

    private func tab(_ tab: AppState.Tab, _ name: String, _ icon: String) -> some View {
        Button { app.hush(); app.tab = tab } label: {
            VStack(spacing: 3) {
                Image(icon).resizable().frame(width: 24, height: 24)
                Text(name).font(.inter(10.5))
            }
            .foregroundStyle(app.tab == tab ? Color.ink : Color.pale)
            .frame(maxWidth: .infinity)
        }
    }
}
