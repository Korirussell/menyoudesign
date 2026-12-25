import XCTest

final class Race: Diner {
    private func race(_ wishes: String..., mine: Bool = true) { open(joined: true, with: [mine ? "-race" : "-crash", "-wait", "5"] + wishes) }

    private func watchItGo(_ friends: Int, _ ate: String = "ate", _ end: String = "eaten in") {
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
        watchItGo(6, "sipped", "finished in")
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
        see("eaten in")
        sleep(1)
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
        see("eaten in")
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
        open(joined: true, with: ["-fullday"])
        quiet()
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

    func testTheFastestPlateTurnsGold() {
        race()
        see("fastest plate this week 11 seconds. The old best was 19 seconds.")
        usleep(600_000)
        shoot("time gold")
        see("eaten in 11 seconds")
        shoot("gold after")
        press("See the whole table")
        sleep(3)
        shoot("gold on the table")
    }

    func testAPlateThatIsntGold() {
        race("-best", "8")
        see("eaten in 11 seconds. This week's gold is 8 seconds. Ben got the first chomp.")
        usleep(600_000)
        shoot("time not gold")
    }

    func testASlowPlateHasNoTime() {
        race("-slowplate")
        see("clean plate · everyone chomped")
        sleep(4)
        shoot("slow plate")
        XCTAssertFalse(app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS 'eaten in'")).firstMatch.exists)
    }

    func testYouWinTheGold() {
        race(mine: false)
        see("5 of 6 ate")
        press("Chomp")
        see("fastest plate this week")
        sleep(1)
        shoot("you won it")
    }
}
