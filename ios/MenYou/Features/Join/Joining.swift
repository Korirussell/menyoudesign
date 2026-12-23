import SwiftUI

struct Joining {
    var code = "", chefKey = "", name = "", room = ""
    var agreed = false
    var hat = Hat.classic
    var closed, open: UIImage?
    var changingFace = false
}

extension AppState {
    func openDoor() async {
        guard ChefKey.saved != nil else { return screen = .code }
        await enterKitchen()
    }

    func findGroup() {
        busyWith {
            let answer = try await self.kitchen.ask("group", ["code": ChefKey.tidy(self.joining.code)], files: [], key: nil)
            struct Room: Decodable { let name: String }
            self.joining.room = try JSONDecoder().decode(Room.self, from: answer).name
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
            guard let closed = new.closed?.pngData(), let open = new.open?.pngData() else { return }
            let faces = [Upload(name: "closed", type: "image/png", data: closed), Upload(name: "open", type: "image/png", data: open)]
            if new.changingFace {
                try await self.kitchen.ask("face", ["hat": new.hat.rawValue], files: faces)
            } else {
                let answer = try await self.kitchen.ask("join", ["code": ChefKey.tidy(new.code), "name": new.name.trimmingCharacters(in: .whitespaces), "hat": new.hat.rawValue, "agreed": true], files: faces, key: nil)
                struct Joined: Decodable { let key: String }
                ChefKey.saved = try JSONDecoder().decode(Joined.self, from: answer).key
            }
            self.joining = Joining()
            await self.enterKitchen()
        }
    }
}
