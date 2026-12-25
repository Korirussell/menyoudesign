import Foundation

extension AppState {
    static let fewestToRace = 4

    func crew(_ id: String) -> Crew? { feed?.groups?.first { $0.id == id } }

    func makeGroup(_ name: String, with friends: [String], id makeId: String) {
        busyWith {
            struct Made: Decodable { let id: String }
            let made = try JSONDecoder().decode(Made.self, from: try await self.kitchen.ask("makeGroup", ["name": name, "who": friends, "makeId": makeId]))
            await self.catchUp()
            self.visit = .group(made.id)
        }
    }

    func invite(_ friend: String, to group: Crew) {
        change("invite", ["group": group.id, "who": [friend]], saying: "\(name(of: friend)) got an invite", orGone: true)
    }

    func answer(_ invite: Invite, yes: Bool) {
        change("answerInvite", ["group": invite.group, "yes": yes], saying: yes ? "You're in \(invite.name)" : "Said no to \(invite.name)", orGone: true)
    }

    func leave(_ group: Crew) {
        busyWith {
            do { try await self.kitchen.ask("leaveGroup", ["group": group.id]) } catch let error as Refused where error.reason == "unknown_group" {}
            await self.catchUp()
            self.visit = nil
            self.say("You left \(group.name) · you're still friends with everybody")
        }
    }
}
