#if DEBUG
import Foundation

final class SampleRecording {
    struct Exchange {
        let name, ask: String, body: [String: Any], answer: Any, reason: String?
        var took = false
    }
    private static let looks: Set = ["feed", "friends", "find", "week", "stats", "scanCode", "link", "whoseCode", "nameFree", "group", "past"]
    private static let random: Set = ["joinId", "postId", "makeId", "timeZone", "have", "before", "levels", "storyLevels", "endpoint"]
    private static let time = /(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d)(\.\d+)?(\+00:00|Z)/
    unowned let kitchen: SampleKitchen
    private var story: [Exchange]
    private let refusal: Exchange?, log: URL?
    private var now = -1
    private let shift: Double

    init(in kitchen: SampleKitchen, folder: String, refusing: String?, log: String?) throws {
        self.kitchen = kitchen
        self.log = log.map { URL(filePath: $0) }
        let folder = URL(filePath: folder), pages = try FileManager.default.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil).filter { $0.pathExtension == "json" }.sorted { $0.lastPathComponent < $1.lastPathComponent }
        story = try pages.map(Self.read)
        refusal = try refusing.map { try Self.read(URL(filePath: $0)) }
        let first = try pages.first.flatMap { try JSONSerialization.jsonObject(with: Data(contentsOf: $0)) as? [String: Any] }?["at"] as? String
        shift = first.flatMap { try? Date($0, strategy: .iso8601) }.map { Date.now.timeIntervalSince($0) } ?? 0
        if let scanned = story.first(where: { $0.ask == "useCode" })?.body["code"] as? String { SampleFriends.heldUp = FriendCode(code: scanned, endsAt: nil) }
        kitchen.social = { [unowned self] in try answer($0, $1) }
        let voice = MainActor.assumeIsolated { Gibberish.speak("this one is so good", as: GibberishVoice(of: "ben")).sound }
        kitchen.pictures = { $0.contains(".m4a") ? voice : Self.picture($0) }
    }

    private static func read(_ page: URL) throws -> Exchange {
        let page = (name: page.deletingPathExtension().lastPathComponent, all: try JSONSerialization.jsonObject(with: Data(contentsOf: page)) as! [String: Any])
        let answer = page.all["answer"] as! [String: Any]
        return Exchange(name: page.name, ask: page.all["ask"] as! String, body: page.all["body"] as! [String: Any], answer: answer, reason: page.all["status"] as? Int == 200 ? nil : answer["error"] as? String ?? "")
    }

    private func answer(_ what: String, _ body: [String: Any]) throws -> Data {
        if let refusal, refusal.ask == what, (refusal.body["before"] == nil) == (body["before"] == nil) {
            write(["ask": what, "body": body, "from": refusal.name, "reason": refusal.reason ?? ""])
            throw Refused(reason: refusal.reason ?? "")
        }
        guard let i = pick(what, body) else {
            write(["ask": what, "body": body, "missing": true])
            throw Refused(reason: what == "whoseCode" ? "unknown_code" : "unknown_ask")
        }
        story[i].took = true
        if !Self.looks.contains(what) { now = i }
        let one = story[i], data = try served(one.answer)
        write(["ask": what, "body": body, "from": one.name, "reason": one.reason ?? "", "misread": Self.misread(what, data) ?? ""])
        if let reason = one.reason { throw Refused(reason: reason) }
        if what == "feed", let have = body["have"] as? String, (one.answer as? [String: Any])?["version"] as? String == have { return Data(#"{"same":true,"version":"\#(have)"}"#.utf8) }
        return data
    }

    private func pick(_ what: String, _ body: [String: Any]) -> Int? {
        let all = story.indices.filter { story[$0].ask == what && (story[$0].body["before"] == nil) == (body["before"] == nil) && (story[$0].answer as? [String: Any])?["same"] == nil }
        let alike = all.map { ($0, likeness(story[$0].body, body)) }, best = alike.map(\.1).max(), fits = alike.filter { $0.1 == best }.map(\.0)
        guard Self.looks.contains(what) else { return fits.first { !story[$0].took } ?? fits.last }
        let next = story.indices.first { $0 > now && !Self.looks.contains(story[$0].ask) } ?? story.count
        let here = fits.filter { $0 > now && $0 < next }
        return here.first { !story[$0].took } ?? here.last ?? fits.last { $0 < next } ?? fits.first
    }

    private func likeness(_ kept: [String: Any], _ asked: [String: Any]) -> Int {
        func plain(_ code: Any?) -> String? { (code as? String).map { $0.uppercased().filter { $0.isLetter || $0.isNumber } } }
        return asked.reduce(0) { $0 + (!Self.random.contains($1.key) && (($1.value as? NSObject) == (kept[$1.key] as? NSObject) || $1.key == "code" && plain($1.value) == plain(kept["code"])) ? 1 : 0) }
    }

    private func served(_ answer: Any) throws -> Data {
        let words = String(decoding: try JSONSerialization.data(withJSONObject: answer), as: UTF8.self)
        return Data(words.replacing(Self.time) { found in
            let then = try! Date(found.1 + "Z", strategy: .iso8601).addingTimeInterval(shift)
            return String(then.ISO8601Format().dropLast()) + (found.2 ?? "") + found.3
        }.utf8)
    }

    private func write(_ line: [String: Any]) {
        var line = line
        if var body = line["body"] as? [String: Any], body["joinId"] != nil {
            body["joinId"] = "hidden"
            line["body"] = body
        }
        guard let log, let data = try? JSONSerialization.data(withJSONObject: line, options: .sortedKeys) else { return }
        if !FileManager.default.fileExists(atPath: log.path()) { FileManager.default.createFile(atPath: log.path(), contents: nil) }
        guard let pen = try? FileHandle(forWritingTo: log) else { return }
        defer { try? pen.close() }
        _ = try? pen.seekToEnd()
        try? pen.write(contentsOf: data + Data("\n".utf8))
    }

    private static func misread(_ what: String, _ data: Data) -> String? {
        struct Key: Decodable { let key: String }
        struct Made: Decodable { let id: String }
        struct Found: Decodable { let people: [Person] }
        struct Won: Decodable { let group: String, cleanIn: Double? }
        struct Bitten: Decodable { let size: BiteSize, devourLeft, clean: Bool?, cleanIn: Double?, won: [Won] }
        struct Failed: Decodable { let error: String }
        let reader = JSONDecoder()
        do {
            if let failed = try? reader.decode(Failed.self, from: data) { return Refused.words[failed.error] == nil ? "no sentence for \(failed.error)" : nil }
            switch what {
            case "feed" where Feed.isSame(data): break
            case "feed": _ = try reader.decode(Feed.self, from: data)
            case "friends": _ = try reader.decode(Contacts.self, from: data)
            case "find": _ = try reader.decode(Found.self, from: data)
            case "befriend", "useCode": _ = try reader.decode(AppState.Tie.self, from: data)
            case "scanCode", "link": _ = try reader.decode(FriendCode.self, from: data)
            case "makeGroup", "post": _ = try reader.decode(Made.self, from: data)
            case "signUp", "join": _ = try reader.decode(Key.self, from: data)
            case "bite": _ = try reader.decode(Bitten.self, from: data)
            case "week": _ = try reader.decode(Week.self, from: data)
            case "stats": _ = try reader.decode(Stats.self, from: data)
            default: break
            }
            return nil
        } catch { return "\(error)" }
    }

    func readAll() -> [String] { story.compactMap { one in (try? served(one.answer)).flatMap { Self.misread(one.ask, $0) }.map { one.name + ": " + $0 } } }

    private static let dishes = ["ramen_garlic", "pasta_pesto", "burger_fries", "tacos_paper", "taco_salad", "dumplings_fried"]

    private static func picture(_ link: String) -> Data? {
        let path = link.split(separator: "?").first.map(String.init) ?? link, number = path.unicodeScalars.reduce(0) { $0 &+ Int($1.value) }
        guard path.contains("/dishes/"), path.hasSuffix(".png") else { return nil }
        return Bundle.main.url(forResource: "sample-\(dishes[number % dishes.count])_cutout", withExtension: "webp").flatMap { try? Data(contentsOf: $0) }
    }
}
#endif
