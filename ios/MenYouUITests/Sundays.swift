import XCTest

final class Sundays: Diner {
    private func sunday(_ wishes: String...) { open(joined: true, with: ["-sunday"] + wishes, expecting: "of the week") }

    func testTheWeekPlaysBack() {
        sunday()
        shoot("sunday start")
        see("eaten in 11 seconds. You cooked it. Nobody has beaten it all week.")
        sleep(1)
        shoot("sunday gold")
        press("More awards")
        see("Ben got there first 6 times")
        see("3 people spent their Devour on Dee's strawberry cake")
        see("Cam's usual plate got 20 minutes faster")
        sleep(1)
        shoot("sunday awards")
        press("See your own stats")
        see("Only you see this")
        sleep(1)
        shoot("your stats")
        scroll(to: app.buttons["The week's plates, Watch"])
    }

    func testAWeekWithoutGold() {
        open(joined: true, with: ["-sunday", "-nogold", "-nameless"], expecting: "first bite")
        see("3 people spent their Devour on Dee's plate")
        sleep(1)
        shoot("sunday no gold")
        press("Done")
        see("Midnight smash burger")
    }

    func testItOpensOnce() {
        sunday()
        press("Skip")
        press("Done")
        sleep(5)
        XCTAssertFalse(app.buttons["Skip"].exists)
    }

    func testEmptyStats() {
        open(joined: true, with: ["-fullday", "-nostats"])
        press("You")
        see("Nothing to count yet")
        sleep(1)
        shoot("empty stats")
    }

    func testTodaysServerHasNoStats() {
        open(joined: true)
        press("You")
        see("Chef key")
        sleep(2)
        XCTAssertFalse(app.staticTexts["Only you see this"].exists)
    }
}
