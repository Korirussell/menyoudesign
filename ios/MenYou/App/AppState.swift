import SwiftUI
import WidgetKit

@Observable @MainActor
final class AppState {
    enum Screen { case opening, code, welcome, agree, name, username, face, teach, home }
    enum Tab { case feed, friends, you }
    enum Visit: Equatable { case myCode, scan, newGroup, group(String) }
    enum Sheet: Identifiable {
        case words(Dish), mine(Dish), stickers(Dish), push, addWidget, forgetSounds, leave
        var onTheTable: Bool {
            switch self {
            case .mine: true
            default: false
            }
        }
        var id: String {
            switch self {
            case .words(let dish): "words" + dish.id
            case .mine(let dish): "mine" + dish.id
            case .stickers(let dish): "stickers" + dish.id
            case .push: "push"
            case .addWidget: "addWidget"
            case .forgetSounds: "forgetSounds"
            case .leave: "leave"
            }
        }
    }

    let kitchen: any Kitchen
    let mouth = Mouth()
    let speaker = Speaker()
    let recorder = Recorder()
    let notes = NotePlayer()
    let pantry = Pantry()
    @ObservationIgnored var notifications: Notifications?

    var screen = Screen.opening
    var tab = Tab.feed
    var sheet: Sheet?
    var cameraOpen = false
    var visit: Visit?
    var contacts: Contacts?
    var serving: Serving?
    var wholeTable = false
    let platePictures = PlatePictures()
    let room = DiningRoom()
    var front: String?
    var hostOut: String?
    var lookingClose = false
    var leavingTable = false
    var busyDoing: String?
    var busy: Bool { busyDoing != nil }
    var toast = ""
    var feed: Feed? {
        didSet { if feed?.newestFromFriends?.bites != oldValue?.newestFromFriends?.bites || feed?.newestFromFriends?.id != oldValue?.newestFromFriends?.id { updateWidget() } }
    }
    var joining = Joining()
    var teaching: Teaching?
    var adding: String?
    var playing: Playing?
    var chomping: String?
    var taping: Taping?
    var mouthFull: String?
    var outgoing: Outgoing?
    var drafts: [ReviewDraft] = []
    var unkind: ReviewDraft?
    var saying = Saying()
    var isWriting = false
    var scrollTo: String?
    var linkedDish: String?
    var greeting: Hello?
    var pointedAt: String?

    var card: TimeCard.Result?
    var weeks: [Week] = []
    var reel: [Week] = []
    var stats: Stats?
    var watchingTheWeek = false
    var wantsStats = false
    @ObservationIgnored var weekTask: Task<Void, Never>?
    @ObservationIgnored var weekIsComing = false
    @ObservationIgnored var cardTask: Task<Void, Never>?
    @ObservationIgnored var beaten: [String: Double] = [:]
    @ObservationIgnored var toastTask: Task<Void, Never>?
    @ObservationIgnored var playTask: Task<Void, Never>?
    @ObservationIgnored var undoTask: Task<Void, Never>?
    @ObservationIgnored var recordTask: Task<Void, Never>?
    @ObservationIgnored var watching: Task<Void, Never>?
    @ObservationIgnored var pages: [Page] = []
    @ObservationIgnored var isTurning = false
    @ObservationIgnored var biting: [String: BiteSize] = [:]
    @ObservationIgnored var nibbling: [String: Nibble] = [:]
    @ObservationIgnored var leftAt: Date?
    @ObservationIgnored var nudging: Task<Void, Never>?
    @ObservationIgnored var nudged = false

    init(kitchen: any Kitchen) { self.kitchen = kitchen }

    #if DEBUG
    @ObservationIgnored var reopen: (() -> Void)?
    var isMadeUp: Bool { kitchen is MadeUpKitchen }
    #else
    let isMadeUp = false
    #endif

    var me: Member? { feed.flatMap { feed in feed.members.first { $0.id == feed.me } } }
    func member(_ id: String) -> Member? { feed?.members.first { $0.id == id } }
    func name(of id: String) -> String { id == feed?.me ? "you" : member(id)?.name ?? "" }

    func face(_ id: String) -> Face {
        guard let member = member(id) else { return .drawn(hat: .classic) }
        return Face(closed: pantry.images[member.closed], open: pantry.images[member.open], hat: member.hat)
    }

    func updateWidget() { WidgetCenter.shared.reloadAllTimelines() }

    func say(_ words: String) {
        toastTask?.cancel()
        toast = words
        toastTask = Task {
            try? await Task.sleep(for: .seconds(3))
            if !Task.isCancelled { toast = "" }
        }
    }

    nonisolated static let sending = "Still sending, one second"

    func busyWith(_ doing: String = sending, _ work: @escaping () async throws -> Void) {
        if let busyDoing { return say(busyDoing) }
        busyDoing = doing
        Task {
            do { try await work() } catch { say(error.localizedDescription) }
            busyDoing = nil
        }
    }

    func hush() {
        room.quiet()
        playTask?.cancel()
        speaker.stop()
        notes.pause()
        mouth.shut()
        playing = nil
    }
}
