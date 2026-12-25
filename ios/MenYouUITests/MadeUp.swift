import XCTest

final class MadeUp: Diner {
    private func pressSwitch(_ name: String) {
        scroll(to: app.buttons[name].firstMatch)
        app.buttons[name].firstMatch.tap()
    }

    private func press(_ name: String, untilISee sight: String) {
        let there = app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", sight)).firstMatch
        for _ in 0..<3 where !there.exists {
            press(name)
            _ = there.waitForExistence(timeout: 6)
        }
        see(sight)
    }

    private func reopen(with wishes: [String] = []) {
        app.terminate()
        app.launchArguments = wishes
        app.launch()
        sleep(3)
    }

    func testMadeUpFriendsReact() {
        open()
        pressSwitch("Try it with made-up friends")
        see("What do friends call you?")
        type("Kori", into: "Your name")
        type("kori", into: "Username")
        shoot("madeup-name")
        press("Next: your face", untilISee: "Snap 1 of 2")
        press("Snap 1 of 2: mouth closed", untilISee: "Snap 2 of 2")
        press("Snap 2 of 2: mouth open", untilISee: "That's my chef")
        press("That's my chef", untilISee: "Skip, use the house voice")
        press("Skip, use the house voice", untilISee: "Post a dish")
        sleep(3)
        shoot("madeup-feed")
        press("Post a dish", untilISee: "Center the dish")
        press("Take photo", untilISee: "Porcelain · swipe to change")
        shoot("madeup-table")
        postIt()
        for i in 0..<9 {
            sleep(2)
            shoot("madeup-race-\(i)")
        }
        for _ in 0..<2 {
            let push = app.buttons["Turn on notifications"].firstMatch, later = app.buttons["Not now"].firstMatch
            guard later.waitForExistence(timeout: 15) else { continue }
            if push.exists {
                push.tap()
                allowIfAsked()
            } else { later.tap() }
        }
        XCUIDevice.shared.press(.home)
        let note = home.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS 'Come and get it'")).firstMatch
        let came = note.waitForExistence(timeout: 70)
        shoot("madeup-note")
        XCTAssertTrue(came, "no notification")
        placeWidget()
        sleep(12)
        shoot("madeup-widget")
        reopen()
        see("made-up friends")
        sleep(3)
        shoot("madeup-again")
        press("You", untilISee: "Notifications, On")
        shoot("madeup-you")
        press("Feed", untilISee: "Friends, 3 waiting")
        press("Friends, 3 waiting", untilISee: "Mika")
        shoot("madeup-friends")
    }

    func testTheRealAccountIsStillThere() {
        open(joined: true)
        reopen(with: ["-sample", "-kept"])
        press("You", untilISee: "Snap your face again")
        pressSwitch("Try it with made-up friends")
        see("made-up friends")
        press("You", untilISee: "@ana")
        sleep(1)
        shoot("madeup-switched")
        XCTAssertFalse(app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Chef key'")).firstMatch.exists)
        scroll(to: app.buttons["Leave and delete everything"].firstMatch)
        press("Leave and delete everything", untilISee: "Leave the test?")
        press("Delete everything", untilISee: "What do friends call you?")
        press("Back", untilISee: "Maple Street")
        gone("made-up friends")
        press("You", untilISee: "Try it with made-up friends")
    }
}
