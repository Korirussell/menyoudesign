import XCTest

final class Conversation: Diner {
    func testTapAFaceToHearIt() {
        open(joined: true, with: ["-fullday"])
        quiet()
        press("Hear Tre")
        see("Tre: ")
        usleep(700_000)
        shoot("1-tre talks")
        quiet()
        press("Chomp")
        see("Chomped")
        press("You chomped this")
        see("You chomped this one")
    }

    func testHoldThePlateToReadEverything() {
        open(joined: true, with: ["-fullday"])
        quiet()
        plate.press(forDuration: 0.8)
        sleep(1)
        shoot("0-held")
        see("everything said")
        sleep(1)
        shoot("1-words")
    }

    func testChompTalkAndTakeItBack() {
        open(joined: true, with: ["-fullday"])
        quiet()
        press("Chomp")
        usleep(500_000)
        shoot("1-chomp")
        see("Chomped")
        press("Say something")
        sleep(1)
        shoot("2-say")
        app.buttons.matching(identifier: "starter").firstMatch.tap()
        see("Your head's on their plate")
        usleep(700_000)
        shoot("3-i talk")
        skipNudge()
        quiet()
        let me = app.buttons["Hear yourself"].firstMatch
        XCTAssertTrue(me.waitForExistence(timeout: 10))
        me.press(forDuration: 0.8)
        see("Say it again")
        sleep(1)
        shoot("4-mine")
        press("Take it back")
        see("You chomped this")
    }

    func testHoldForABiggerBite() {
        open(joined: true, with: ["-fullday"])
        quiet()
        app.buttons["Chomp"].firstMatch.press(forDuration: 1.4)
        usleep(500_000)
        shoot("1-devour")
        see("Chomped")
        usleep(1_200_000)
        shoot("2-mic glows")
    }

    func testSwatFriendsOffYourPlate() {
        open(joined: true, with: ["-fullday"])
        for _ in 0..<3 { app.swipeUp(velocity: .fast); usleep(700_000) }
        see("off your plate")
        let first = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Swat '")).firstMatch, name = first.label
        shoot("1-munching")
        first.tap()
        usleep(300_000)
        shoot("2-swat")
        XCTAssertTrue(app.buttons[name].waitForNonExistence(timeout: 5))
    }
}
