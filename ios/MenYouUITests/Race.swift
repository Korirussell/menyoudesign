import XCTest

final class Race: Diner {
    private func race(_ wishes: String..., mine: Bool = true) { open(joined: true, with: [mine ? "-race" : "-crash", "-wait", "5"] + wishes) }

    private func watchItGo(_ friends: Int, _ ate: String = "ate", _ end: String = "clean plate") {
        see("0 of \(friends) \(ate)")
        shoot("race \(friends) asleep")
        XCTAssertTrue(app.staticTexts.matching(NSPredicate(format: "label MATCHES %@", "[1-5] of \(friends) \(ate)")).firstMatch.waitForExistence(timeout: 20))
        sleep(4)
        shoot("race \(friends) going")
        see(end)
    }

    func testSixFriendsCrashIn() {
        race()
        XCTAssertTrue(shown("Ben hasn't had any yet").exists)
        watchItGo(6)
        XCTAssertTrue(shown("Swat Ben").exists)
        sleep(2)
        shoot("race 6 clean")
    }

    func testThreeSharesAndSeven() {
        for friends in [3, 7] {
            race("-guests", "\(friends)")
            watchItGo(friends)
        }
    }

    func testADrinkGoesDownByShares() {
        race("-raced", "f12")
        watchItGo(6, "sipped", "all gone")
        sleep(2)
        shoot("drink gone")
    }

    func testYouFinishAFriendsPlate() {
        race(mine: false)
        see("You haven't had yours yet")
        see("5 of 6 ate")
        sleep(2)
        shoot("last one left")
        press("Chomp")
        see("clean plate")
        sleep(3)
        shoot("you finished it")
    }

    func testSwattingChangesNothing() {
        race()
        gone("0 of 6 ate")
        let ben = shown("Swat Ben")
        for _ in 0..<3 { ben.tap(); usleep(700_000) }
        shoot("swatted")
        let cam = shown("Swat Cam")
        cam.swipeLeft(velocity: .fast)
        usleep(250_000)
        shoot("flicked")
        see("clean plate")
        XCTAssertTrue(shown("Swat Ben").exists)
    }

    func testTheWholeTableShowsShares() {
        open(joined: true, with: ["-fullday"])
        quiet()
        press("See the whole table")
        sleep(3)
        shoot("shares on the table")
    }

    func testTheFoodComesBackWholeThenGoesAgain() {
        open(joined: true, with: ["-fullday"])
        for i in 0..<9 { usleep(700_000); shoot("cough \(i)") }
    }

    func testOneDevourADay() {
        race(mine: false)
        shown("Chomp").press(forDuration: 1)
        usleep(650_000)
        shoot("devour")
        see("Chomped")
        skipNudge()
        app.swipeUp(velocity: .fast)
        sleep(2)
        shown("Chomp").press(forDuration: 1)
        see("You used today's Devour")
        shoot("second devour")
        see("Chomped")
    }

    func testADevourUsedOnAnotherPhone() {
        race("-devouredelsewhere", mine: false)
        shown("Chomp").press(forDuration: 1)
        see("You used today's Devour")
        see("Chomped")
    }

    func testTodaysServerHasNoDevour() {
        open(joined: true)
        shown("Chomp").press(forDuration: 1)
        see("Chomped")
        gone("You used today's Devour")
    }

    func testChug() {
        race("-raced", "f12", mine: false)
        shown("Sip").press(forDuration: 1)
        usleep(900_000)
        shoot("chug")
        see("Sipped")
    }
}
