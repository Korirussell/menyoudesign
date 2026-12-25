#if DEBUG
import UserNotifications

enum MadeUpNotes {
    static func send(_ plan: MadeUpPlan, from name: String, about dish: Dish?) {
        let wait = plan.at.timeIntervalSinceNow, plate = dish?.name ?? "", isDrink = dish?.isDrink == true, isMine = dish?.who == "me"
        let words: (title: String, body: String)? = switch plan.what {
        case .bite(.devour) where isMine: ("\(name) \(isDrink ? "chugged" : "devoured") \(plate.isEmpty ? isDrink ? "your drink" : "your dish" : plate)", "You got today's only \(isDrink ? "chug" : "Devour").")
        case .review where isMine: ("\(name) reviewed \(plate.isEmpty ? "your dish" : plate)", "Their head is on your plate. Tap to hear it.")
        case .answer: ("\(name) answered you", plate.isEmpty ? "Tap to hear it." : "On \(plate). Tap to hear it.")
        case .befriend: ("\(name) wants to be friends", "Say yes and you'll see each other's food.")
        case .serve: ("\(name) put \(isDrink ? "a drink" : "food") up", (plate.isEmpty ? "" : plate + ". ") + "Come and get it.")
        default: nil
        }
        guard let words, wait > 0 else { return }
        let note = UNMutableNotificationContent()
        (note.title, note.body, note.sound) = (words.title, words.body, .default)
        note.userInfo = plan.what == .befriend ? ["about": "ask", "who": plan.who] : ["dish": plan.dish]
        UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: UserDefaults.madeUp + plan.id, content: note, trigger: UNTimeIntervalNotificationTrigger(timeInterval: wait, repeats: false)))
    }

    static func forget() {
        let center = UNUserNotificationCenter.current()
        center.getPendingNotificationRequests { center.removePendingNotificationRequests(withIdentifiers: $0.map(\.identifier).filter { $0.hasPrefix(UserDefaults.madeUp) }) }
        center.getDeliveredNotifications { center.removeDeliveredNotifications(withIdentifiers: $0.map(\.request.identifier).filter { $0.hasPrefix(UserDefaults.madeUp) }) }
    }
}
#endif
