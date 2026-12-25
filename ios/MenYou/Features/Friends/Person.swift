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

    func standing(of who: String) -> Person.Standing {
        if friends.contains(where: { $0.id == who }) { return .friends }
        if asks.contains(where: { $0.id == who }) { return .asks }
        return asked.contains { $0.id == who } ? .asked : .none
    }
}

struct FriendCode: Codable, Equatable {
    let code: String
    let endsAt: String?
    private static let door = "menyou://friend/"

    var link: String { Self.door + code }
    var ends: Date? { endsAt.flatMap { try? Date($0.replacing(/\.\d+/, with: ""), strategy: .iso8601) } }

    static func read(_ text: String) -> String? { text.uppercased().firstMatch(of: /[A-Z2-9]{20}/).map { String($0.output) } }
}
