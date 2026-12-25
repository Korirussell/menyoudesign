import Foundation

struct Person: Codable, Identifiable, Equatable {
    enum Standing: String, Codable {
        case friends, asks, asked, none
        init(from decoder: any Decoder) throws { self = Standing(rawValue: try decoder.singleValueContainer().decode(String.self)) ?? .none }
    }
    let id, name: String
    let username: String?
    var hat: Hat?
    var standing: Standing?
    var common: Int?

    var handle: String { username.map { "@" + $0 } ?? "no username yet" }
    var about: String {
        guard standing != .friends, let common, common > 0 else { return handle }
        return "\(handle)\n\(common) in common"
    }
}

struct Invite: Codable, Identifiable, Equatable {
    let group, name: String
    let from: String?
    let people: [Person]?
    var id: String { group }

    var strangers: [Person] { (people ?? []).filter { $0.standing != .friends } }
}

struct Contacts: Codable, Equatable {
    let username: String?
    var findable: Bool
    let friends, asks, asked: [Person]
    let invites: [Invite]
    let blocked: [Person]

    func knows(_ id: String) -> Bool { invites.contains { $0.group == id } || (friends + asks + asked).contains { $0.id == id } }

    func standing(of who: String) -> Person.Standing {
        if friends.contains(where: { $0.id == who }) { return .friends }
        if asks.contains(where: { $0.id == who }) { return .asks }
        return asked.contains { $0.id == who } ? .asked : .none
    }
}

struct FriendCode: Codable, Equatable {
    let code: String
    let endsAt: String?
    private static let door = "menyou://friend/", short = 8

    var link: String { Self.door + code }
    var ends: Date? { endsAt.flatMap { try? Date($0.replacing(/\.\d+/, with: ""), strategy: .iso8601) } }

    var spoken: String { code.count == Self.short ? code.prefix(4) + "-" + code.suffix(4) : code }

    static func read(_ text: String) -> String? {
        let text = text.uppercased(), whole = text.filter { !$0.isWhitespace && $0 != "-" }
        if let scanned = text.firstMatch(of: /[A-Z2-9]{20}/) { return String(scanned.output) }
        if whole.wholeMatch(of: /[A-Z2-9]{8}/) != nil { return whole }
        return text.matches(of: /[A-Z2-9]{4}-[A-Z2-9]{4}\b/).last.map { String($0.output).replacing("-", with: "") }
    }
}
