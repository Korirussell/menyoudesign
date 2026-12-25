import SwiftUI

struct Joining {
    static let seats = 8, faceSide = 480, nameAgain = ["username_taken", "bad_username", "bad_words", "too_short"]
    static let byFriendsId = "friends"
    var code = "", chefKey = "", name = "", room = "", username = ""
    var isByFriends = false
    var free = "", trouble = ""
    var isAdult = false, agreed = false
    var hat = Hat.classic
    var closed, open: UIImage?
    var changingFace = false
}

enum Door {
    private static let seen = "signs-up-by-friends", lasts = 24 * 3600.0

    static var isByFriends: Bool { (UserDefaults.pocket.object(forKey: seen) as? Date).map { 0..<lasts ~= Date.now.timeIntervalSince($0) } ?? false }
    static func remember() { UserDefaults.pocket.set(Date.now, forKey: seen) }
    static func forget() { UserDefaults.pocket.removeObject(forKey: seen) }
}

extension AppState {
    func openDoor() async {
        guard ChefKey.saved != nil else { return await findDoor() }
        serveLeftovers()
        await enterKitchen()
    }

    func findDoor() async {
        joining = Joining()
        if isMadeUp {
            joining.isByFriends = true
            return screen = .name
        }
        do {
            joining.isByFriends = try await signsUpByFriends()
            screen = joining.isByFriends ? .welcome : .code
        } catch { screen = .welcome }
    }

    private func signsUpByFriends() async throws -> Bool {
        if Door.isByFriends { return true }
        do { _ = try await kitchen.ask("whoseCode", ["code": ""], files: [], key: nil) } catch let error as Refused where error.reason == "unknown_ask" { return false } catch is Refused {}
        Door.remember()
        return true
    }

    func checkUsername() async {
        let name = joining.username
        guard joining.isByFriends, joining.hasUsername, joining.free != name else { return }
        do { try await kitchen.ask("nameFree", ["username": name, "joinId": ChefKey.joinId(for: Joining.byFriendsId)], files: [], key: nil) } catch let error as Refused where Joining.nameAgain.contains(error.reason) {
            if joining.username == name { joining.trouble = error.localizedDescription }
            return
        } catch { return }
        joining.free = name
    }

    func leaveNaming() {
        #if DEBUG
        if isMadeUp { return leaveMadeUp() }
        #endif
        screen = .agree
    }

    func leaveName() {
        busyWith {
            await self.checkUsername()
            if self.joining.trouble.isEmpty { self.screen = .face }
        }
    }

    func comeIn() {
        busyWith {
            self.joining.isByFriends = try await self.signsUpByFriends()
            self.screen = self.joining.isByFriends ? .agree : .code
        }
    }

    func pickUsername() {
        busyWith {
            try await self.kitchen.ask("username", ["username": self.joining.username])
            self.joining = Joining()
            await self.enterKitchen()
        }
    }

    func findGroup() {
        busyWith {
            let code = ChefKey.tidy(self.joining.code)
            let answer = try await self.kitchen.ask("group", ["code": code], files: [], key: nil)
            struct Room: Decodable { let name: String, size: Int }
            let room = try JSONDecoder().decode(Room.self, from: answer)
            if room.size >= Joining.seats, ChefKey.startedJoin(code) == nil { throw Refused(reason: "group_full") }
            self.joining.room = room.name
            self.screen = .agree
        }
    }

    func comeBack() {
        busyWith {
            let key = ChefKey.tidy(self.joining.chefKey)
            _ = try await self.kitchen.ask("feed", [:], files: [], key: key)
            ChefKey.saved = key
            await self.enterKitchen()
        }
    }

    func changeFace() {
        joining = Joining(hat: me?.hat ?? .classic, changingFace: true)
        screen = .face
    }

    func leaveFace() { screen = joining.changingFace ? .home : .name }

    func keepFace() {
        busyWith {
            let new = self.joining
            guard let closed = await SmallPNG.data(of: new.closed?.cgImage, longest: Joining.faceSide), let open = await SmallPNG.data(of: new.open?.cgImage, longest: Joining.faceSide) else { return self.say("That face didn't save. Snap it again") }
            let faces = [Upload(name: "closed", type: "image/png", data: closed), Upload(name: "open", type: "image/png", data: open)]
            if new.changingFace {
                try await self.kitchen.ask("face", ["hat": new.hat.rawValue], files: faces)
            } else {
                do { try await new.isByFriends ? self.signUp(as: new, faces) : self.join(as: new, faces) } catch let error as Refused where new.isByFriends && Joining.nameAgain.contains(error.reason) {
                    self.screen = .name
                    if error.reason.hasSuffix("username") || error.reason == "username_taken" { return self.joining.trouble = error.localizedDescription }
                    throw error
                } catch let error as Refused where new.isByFriends && error.reason == "unknown_ask" {
                    Door.forget()
                    return await self.findDoor()
                }
            }
            self.joining = Joining()
            await self.enterKitchen(isNew: !new.changingFace)
        }
    }

    private func signUp(as new: Joining, _ faces: [Upload]) async throws {
        let answer = try await kitchen.ask("signUp", ["name": new.name.trimmingCharacters(in: .whitespaces), "username": new.username, "hat": new.hat.rawValue, "timeZone": TimeZone.current.identifier, "agreed": true, "joinId": ChefKey.joinId(for: Joining.byFriendsId)], files: faces, key: nil)
        ChefKey.saved = try JSONDecoder().decode(Joined.self, from: answer).key
    }

    private struct Joined: Decodable { let key: String }

    private func join(as new: Joining, _ faces: [Upload]) async throws {
        let code = ChefKey.tidy(new.code)
        do {
            let answer = try await kitchen.ask("join", ["code": code, "name": new.name.trimmingCharacters(in: .whitespaces), "hat": new.hat.rawValue, "agreed": true, "joinId": ChefKey.joinId(for: code)], files: faces, key: nil)
            ChefKey.saved = try JSONDecoder().decode(Joined.self, from: answer).key
        } catch let error as Refused where ["group_full", "unknown_group"].contains(error.reason) {
            ChefKey.forgetJoin()
            throw error
        }
    }
}
