import Foundation

extension AppState {
    struct Tie: Decodable { let who, name: String, standing: Person.Standing }

    func meetFriends() async {
        guard let answer = try? await kitchen.ask("friends"), let now = try? JSONDecoder().decode(Contacts.self, from: answer) else { return }
        contacts = now
    }

    func catchUp() async {
        await meetFriends()
        await refreshQuietly()
    }

    func find(_ words: String) async throws -> [Person] {
        struct Found: Decodable { let people: [Person] }
        return try JSONDecoder().decode(Found.self, from: try await kitchen.ask("find", ["words": words])).people
    }

    func befriend(_ who: Person) {
        busyWith {
            let tie = try JSONDecoder().decode(Tie.self, from: try await self.kitchen.ask("befriend", ["who": who.id]))
            await self.catchUp()
            self.say(tie.standing == .friends ? "You and \(tie.name) are friends" : "Asked · \(tie.name) has to say yes")
        }
    }

    func letGo(_ who: Person) {
        let words = switch contacts?.standing(of: who.id) {
        case .friends: "\(who.name) isn't your friend anymore · nobody is told"
        case .asked: "Took it back"
        default: "Said no · \(who.name) isn't told"
        }
        change("letGo", ["who": who.id], saying: words)
    }

    func block(_ who: Person) { change("block", ["who": who.id], saying: "\(who.name) is blocked · nobody is told") }
    func unblock(_ who: Person) { change("unblock", ["who": who.id], saying: "\(who.name) can find you again") }

    func letPeopleFindMe(_ on: Bool) {
        contacts?.findable = on
        change("findable", ["on": on], saying: on ? "People can find you in search" : "You're out of search · your code still works")
    }

    func change(_ what: String, _ body: [String: Any], saying words: String, orGone: Bool = false) {
        busyWith {
            do { try await self.kitchen.ask(what, body) } catch {
                await self.meetFriends()
                if orGone, (error as? Refused)?.reason == "unknown_group" { throw Refused(reason: "gone_group") }
                throw error
            }
            await self.catchUp()
            self.say(words)
        }
    }

    func friendCode(_ kind: String, fresh: Bool = false) async throws -> FriendCode {
        try JSONDecoder().decode(FriendCode.self, from: try await kitchen.ask(kind, fresh ? ["fresh": true] : [:]))
    }

    func use(code: String) async throws -> Tie {
        let tie = try JSONDecoder().decode(Tie.self, from: try await kitchen.ask("useCode", ["code": code]))
        await catchUp()
        return tie
    }
}
