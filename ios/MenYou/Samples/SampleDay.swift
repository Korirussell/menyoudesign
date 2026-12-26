#if DEBUG
import SwiftUI

enum SampleDay: String, CaseIterable {
    case full, slow, race, crash, sunday
    private static let hats: [String: Hat] = ["you": .classic, "ben": .mango, "cam": .blueberry, "dee": .tomato, "tre": .matcha, "noor": .tomato, "sam": .pepper]
    private static let plate = CGPoint(x: 195, y: 338)
    private static let places: [Setting.Kind: (Double, Double, Double)] = [.receipt: (47, 470, -8), .place: (338, 474, 9), .photo: (58, 212, -9)]

    private struct Book: Decodable {
        struct Person: Decodable { let id, name: String; let face: String? }
        struct Spot: Decodable { let x, y, r: Double }
        struct Thing: Decodable { let kind: Setting.Kind; let name, from, total, caption: String?; let who: [String]?; let at: Spot? }
        struct Said: Decodable { let who, says: String }
        struct Post: Decodable { let id, who, at, name, photo: String; let homemade: Bool?; let serving: Fare?; let says: String?; let chomps: [String]; let table: [[Said]]; let setting: [Thing]? }
        struct Day: Decodable { let group: String; let people: [String]?; let posts: [Post] }
        let people: [Person]
        let full, slow: Day
    }

    @MainActor
    func lay(on kitchen: SampleKitchen) {
        let book = try! JSONDecoder().decode(Book.self, from: Data(contentsOf: Bundle.main.url(forResource: "sample-days", withExtension: "json")!)), day = self == .slow ? book.slow : book.full
        let people = book.people.filter { day.people?.contains($0.id) ?? true }
        kitchen.group = day.group
        kitchen.spoken = SampleSpeech.file
        kitchen.people = people.map { (Self.id($0.id), $0.id == "you" ? "Kori" : $0.name, Self.hats[$0.id] ?? .classic) }
        for person in book.people {
            for mouth in ["open", "closed"] { kitchen.faces["faces/\(Self.id(person.id))-\(mouth)"] = Self.file("face-\(person.face ?? person.id)-\(mouth)") }
        }
        kitchen.dishes = day.posts.map { dish($0, on: kitchen) }
        kitchen.race = nil
        kitchen.devourLeft = self == .slow ? nil : true
        kitchen.gold = nil
        kitchen.answers = [:]
        guard self != .slow else { return }
        for i in kitchen.dishes.indices { kitchen.dishes[i].setTable(for: kitchen.people.map(\.0)) }
        kitchen.serveGold()
        kitchen.answers = ["week": { [unowned kitchen] in try JSONEncoder().encode(kitchen.week) }, "stats": { [unowned kitchen] in try JSONEncoder().encode(kitchen.stats) }]
        if [.race, .crash].contains(self) { startRace(on: kitchen) }
    }

    private static func id(_ who: String) -> String { who == "you" ? "me" : who }

    private static func file(_ name: String) -> Data {
        let url = Bundle.main.url(forResource: "sample-" + name, withExtension: "webp") ?? Bundle.main.url(forResource: "sample-" + name, withExtension: "png")
        return try! Data(contentsOf: url!)
    }

    @MainActor
    private func dish(_ post: Book.Post, on kitchen: SampleKitchen) -> Dish {
        let photo = "dishes/\(post.photo).png"
        kitchen.faces[photo] = Self.file(post.photo)
        let things = (post.setting ?? []).map { thing in
            let spot = thing.at.map { ($0.x, $0.y, $0.r) } ?? Self.places[thing.kind]!
            var set = Setting(kind: thing.kind, x: (spot.0 - Self.plate.x) / TableThing.plateWidth, y: (spot.1 - Self.plate.y) / TableThing.plateWidth, turn: spot.2, total: thing.total, from: thing.from, name: thing.name, caption: thing.caption)
            if let who = thing.who {
                set.photo = "taped/\(post.id).jpg"
                kitchen.faces[set.photo!] = Self.groupPhoto(who.map { kitchen.faces["faces/\(Self.id($0))-\(["open", "closed"].randomElement()!)"]! })
            }
            return set
        }
        let reviews = post.table.map { said in
            Review(who: Self.id(said[0].who), kind: SampleSpeech.path(post: post.id, who: said[0].who) == nil ? .typed : .voice, words: said[0].says, recording: SampleSpeech.path(post: post.id, who: said[0].who), levels: nil, comebacks: said.dropFirst().enumerated().map { Comeback(id: "\(post.id)-\(said[0].who)-\($0.offset)", who: Self.id($0.element.who), kind: .typed, words: $0.element.says, recording: nil, levels: nil) })
        }
        return Dish(id: post.id, who: Self.id(post.who), name: post.name, photo: photo, at: Self.today(post.at), source: post.homemade == true ? .cooked : .takeout, daysAgo: 0, bites: post.chomps.map(Self.id), biteSizes: [:], plate: "porcelain", stickers: [], reviews: reviews, story: post.says.map { Story(kind: .typed, words: $0, recording: nil, levels: nil) }, serving: post.serving, setting: things)
    }

    private static func today(_ clock: String) -> String {
        let reader = DateFormatter()
        reader.locale = Locale(identifier: "en_US_POSIX")
        reader.dateFormat = "yyyy-MM-dd h:mm a"
        reader.defaultDate = .now
        return reader.date(from: Date.now.formatted(.iso8601.year().month().day()) + " " + clock)!.ISO8601Format()
    }

    private static func groupPhoto(_ faces: [Data]) -> Data {
        let shirts: [UInt32] = [0xE8837A, 0x86B3DE, 0xF7DA92, 0x8FBF9A, 0xEFA3BD], size = CGSize(width: 320, height: 312)
        return UIGraphicsImageRenderer(size: size).image { page in
            UIColor(Color(hex: 0x8A4D33)).setFill()
            page.fill(CGRect(origin: .zero, size: size))
            UIColor(Color(hex: 0xFFDF9A)).setFill()
            for (x, y, r) in [(58.0, 50.0, 20.0), (186, 28, 16), (275, 62, 20)] { page.cgContext.fillEllipse(in: CGRect(x: x - r, y: y - r, width: r * 2, height: r * 2)) }
            for (i, face) in faces.enumerated() {
                let x = size.width / Double(faces.count) * (Double(i) + 0.5), up = i % 2 == 0 ? 0.0 : 36
                UIColor(Color(hex: shirts[i])).setFill()
                UIBezierPath(roundedRect: CGRect(x: x - 68, y: 216 - up, width: 136, height: 200), cornerRadius: 56).fill()
                UIImage(data: face)?.draw(in: CGRect(x: x - 68, y: 112 - up, width: 136, height: 132))
            }
        }.jpegData(compressionQuality: 0.9)!
    }
}

struct SampleDaySwitch: View {
    @Environment(AppState.self) private var app

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("Sample day").font(.archivo(16, 600))
            HStack(spacing: 6) { ForEach(SampleDay.allCases, id: \.self) { day in
                Chip(label: day.rawValue, on: false) {
                    day.lay(on: app.kitchen as! SampleKitchen)
                    app.pantry.empty()
                    app.busyWith {
                        try await app.refresh()
                        app.tab = .feed
                        AppState.pretendsSunday = day == .sunday
                        AppState.forgetTheWeek()
                        app.lookBackAtTheWeek()
                    }
                }
                .accessibilityLabel("\(day.rawValue) day")
            } }
        }
        .frame(minHeight: 52)
    }
}
#endif
