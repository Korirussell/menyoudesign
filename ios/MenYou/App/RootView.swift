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
            case .welcome: WelcomeScreen()
            case .agree: AgreeScreen()
            case .name: NameScreen()
            case .username: UsernameScreen()
            case .face: FaceScreen()
            case .teach: TeachScreen()
            case .home: HomeScreen()
            }
            Group {
                switch app.sheet {
                case .say(let dish, let to, let words): TableSheet(headroom: SaySheet.headroom, close: closeSheet) { SaySheet(dish: dish, to: to, words: words) }
                case .words(let dish): TableSheet(close: closeSheet) { EverythingSaid(dish: dish) }
                case .mine(let dish): TableSheet(close: closeSheet) { MyReview(dish: dish) }
                default: EmptyView()
                }
            }
            .id(app.sheet?.id)
            if app.sheet?.onTheTable != false { ToastView(text: app.toast) }
        }
        .madeUpTag()
        .foregroundStyle(Color.ink)
        .font(.archivo(15))
        .sheet(item: Binding { app.sheet.flatMap { $0.onTheTable ? nil : $0 } } set: { if $0 == nil, app.sheet?.onTheTable == false { app.sheet = nil } }) { sheet in
            Group {
                switch sheet {
                case .say, .words, .mine: EmptyView()
                case .stickers(let dish): StickerSheet(dish: dish).fittedSheet()
                case .push: PushSheet().fittedSheet()
                case .addWidget: AddWidgetSheet().fittedSheet()
                case .forgetSounds: ForgetSoundsSheet().fittedSheet()
                case .leave: LeaveSheet().fittedSheet()
                }
            }
            .environment(app)
            .foregroundStyle(Color.ink)
            .overlay { ToastView(text: app.toast) }
        }
        .fullScreenCover(isPresented: $app.cameraOpen) { CameraScreen().madeUpTag().environment(app).dynamicTypeSize(.readable).foregroundStyle(Color.ink) }
        .fullScreenCover(isPresented: $app.watchingTheWeek) { SundayScreen(weeks: app.reel).madeUpTag().environment(app).dynamicTypeSize(.readable) }
        .fullScreenCover(isPresented: Binding { app.visit != nil } set: { if !$0 { app.visit = nil } }) { VisitScreen().madeUpTag().environment(app).dynamicTypeSize(.readable).foregroundStyle(Color.ink) }
        .dynamicTypeSize(.readable)
        .onChange(of: app.sheet?.id) { _, opened in if opened != nil { app.toast = "" } }
        .onChange(of: app.handsFull) { _, full in if !full { app.openTappedDish() } }
        .onReceive(NotificationCenter.default.publisher(for: AVAudioSession.interruptionNotification).receive(on: RunLoop.main)) { news in
            if news.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt == AVAudioSession.InterruptionType.began.rawValue { app.interrupted() }
        }
        .onChange(of: phase) { _, now in app.phaseChanged(to: now) }
    }

    private func closeSheet() { app.sheet = nil }
}

private struct OpeningScreen: View {
    var body: some View {
        Muncher(face: .drawn(hat: .classic), size: 96)
            .onCloth(Cloth.plain)
            .accessibilityElement().accessibilityLabel("Opening the kitchen")
    }
}

struct HomeScreen: View {
    @Environment(AppState.self) private var app

    var body: some View {
        ZStack(alignment: .bottom) {
            switch app.tab {
            case .feed: FeedScreen()
            case .friends: FriendsScreen()
            case .you: SettingsScreen()
            }
            VStack(spacing: 0) {
                if let outgoing = app.outgoing { UndoBar(outgoing: outgoing) }
                Dock()
            }
            .padding(.bottom, 24)
            .animation(.easeOut(duration: 0.25), value: app.outgoing == nil)
            .frame(maxHeight: .infinity, alignment: .bottom)
            .ignoresSafeArea()
        }
        .modifier(Unkind())
    }
}
