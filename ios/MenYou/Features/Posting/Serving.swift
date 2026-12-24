import SwiftUI

@Observable @MainActor
final class Serving {
    nonisolated static let longestName = 32, longestStory = 90, shortestStory = 2, longestPlace = 24, longestTotal = 12, longestCaption = 24
    private static let cutSide = 600, tapedSide = 700.0, middle = CGPoint(x: 195, y: 338)
    private static let reach = (left: -161.0, right: 161.0, up: -210.0, down: 182.0)
    private static let spots: [Setting.Kind: (x: Double, y: Double, turn: Double)] = [.receipt: (47, 470, -8), .place: (338, 474, 9), .photo: (58, 212, -9)]

    struct Told {
        let kind: LineKind
        var words: String?
        var sound: Data?
        var levels: [Double] = []
        var ms = 0.0
    }

    let postId = UUID().uuidString
    private(set) var shot: Shot
    var plate: PlateStyle
    var name = ""
    private(set) var fare = Fare.food
    @ObservationIgnored private var guessing: Task<Void, Never>?
    @ObservationIgnored private var isPicked = false
    private(set) var setting: [Setting] = []
    private(set) var pictures: [Setting.Kind: UIImage] = [:]
    var story: Told?
    var unkind = false
    @ObservationIgnored var listening: Task<Void, Never>?
    @ObservationIgnored private var packed: Task<Data?, Never>?

    init(_ shot: Shot) {
        self.shot = shot
        plate = shot.cutout == nil ? .photo : .porcelain
        pack()
    }

    func swap(for shot: Shot) {
        self.shot = shot
        if plate == .photo { plate = .porcelain }
        pack()
    }

    func pick(_ fare: Fare) {
        isPicked = true
        self.fare = fare
    }

    private func pack() {
        let cut = shot.cutout?.cgImage, seen = cut ?? shot.photo.cgImage
        guessing = Task {
            let guess = await Fare.guess(from: seen)
            if !isPicked { fare = guess }
        }
        packed = Task(priority: .utility) { await SmallPNG.data(of: cut, longest: Self.cutSide) }
    }

    func has(_ kind: Setting.Kind) -> Bool { setting.contains { $0.kind == kind } }

    func put(_ kind: Setting.Kind, picture: UIImage? = nil, _ write: (inout Setting) -> Void = { _ in }) {
        let spot = Self.spots[kind]!, old = setting.first { $0.kind == kind }
        var thing = Setting(kind: kind, x: old?.x ?? (spot.x - Self.middle.x) / TableThing.plateWidth, y: old?.y ?? (spot.y - Self.middle.y) / TableThing.plateWidth, turn: spot.turn)
        write(&thing)
        pictures[kind] = picture
        setting.removeAll { $0.kind == kind }
        setting.append(thing)
    }

    func take(_ kind: Setting.Kind) {
        setting.removeAll { $0.kind == kind }
        pictures[kind] = nil
    }

    func move(_ kind: Setting.Kind, to x: Double, _ y: Double) {
        guard let i = setting.firstIndex(where: { $0.kind == kind }) else { return }
        let wide = TableThing.plateWidth, reach = Self.reach
        setting[i].x = min(reach.right, max(reach.left, x * wide)) / wide
        setting[i].y = min(reach.down, max(reach.up, y * wide)) / wide
    }

    func order(cookingOnly: Bool) async -> (body: [String: Any], files: [Upload])? {
        let cut = plate == .photo ? nil : await packed?.value
        guard let data = cut ?? shot.photo.jpegData(compressionQuality: 0.55) else { return nil }
        await guessing?.value
        let homemade = cookingOnly || setting.contains { $0.kind == .place && $0.name == Setting.homemade }
        var files = [Upload(name: "photo", type: cut == nil ? "image/jpeg" : "image/png", data: data)], laid = setting
        var body: [String: Any] = ["name": name.trimmingCharacters(in: .whitespacesAndNewlines), "source": (homemade ? FoodSource.cooked : .takeout).rawValue, "plate": plate.rawValue, "serving": fare.rawValue, "postId": postId]
        if has(.photo) {
            if let taped = pictures[.photo]?.jpegData(compressionQuality: 0.6) { files.append(Upload(name: "taped", type: "image/jpeg", data: taped)) } else { laid.removeAll { $0.kind == .photo } }
        }
        body["setting"] = laid.map(\.asked)
        if let story {
            body["storyKind"] = story.kind.rawValue
            body["storyWords"] = story.words
            if let sound = story.sound {
                body["storyLevels"] = story.levels
                files.append(Upload(name: "story", type: "audio/mp4", data: sound))
            }
        }
        return (body, files)
    }

    static func shrunk(_ photo: UIImage) async -> UIImage {
        let scale = min(1, tapedSide / max(photo.size.width, photo.size.height))
        return await photo.byPreparingThumbnail(ofSize: CGSize(width: photo.size.width * scale, height: photo.size.height * scale)) ?? photo
    }
}

extension Setting {
    init(kind: Kind, x: Double, y: Double, turn: Double) { (self.kind, self.x, self.y, self.turn) = (kind, x, y, turn) }

    var asked: [String: Any] {
        var body: [String: Any] = ["kind": kind.rawValue, "x": x, "y": y, "turn": turn]
        for (key, words) in ["total": total, "from": from, "name": name, "caption": caption] { if let words, !words.isEmpty { body[key] = words } }
        return body
    }
}
