import XCTest

final class Moderation: Diner {
    private func choose(_ choice: String, from menu: String) {
        let more = app.buttons[menu].firstMatch
        scroll(to: more)
        more.tap()
        press(choice)
    }

    func testReportingEachKindHidesIt() {
        open(joined: true)
        readWords()
        choose("Report this comeback", from: "Report or hide Ben's comeback")
        see("Reported and hidden")
        gone("you asked for it")
        choose("Report this review", from: "Report or hide Cam's review")
        gone("ok this is SO spicy")
        close()
        press("Report or hide Ben's dish")
        sleep(1)
        shoot("1-menu")
        press("Report Ben")
        see("you can hide Ben too")
        XCTAssertTrue(app.staticTexts["Caramel Banana Croffle"].exists)
        choose("Report this dish", from: "Report or hide Ben's dish")
        gone("Caramel Banana Croffle")
    }

    func testHidingAPersonAndBringingThemBack() {
        open(joined: true)
        readWords()
        choose("Hide this review", from: "Report or hide Dee's review")
        gone("who taught you")
        close()
        choose("Hide Ben", from: "Report or hide Ben's dish")
        see("Ben is hidden")
        gone("Caramel Banana Croffle")
        scroll(to: app.buttons["Swat Cam off your plate"])
        XCTAssertFalse(app.buttons["Swat Ben off your plate"].exists)
        press("You")
        scroll(to: app.buttons["Bring back Ben"])
        shoot("2-hidden people")
        press("Bring back Ben")
        gone("Hidden people")
        press("Feed")
        for _ in 0..<4 { app.swipeDown(velocity: .fast) }
        see("Caramel Banana Croffle")
        readWords()
        see("you asked for it")
    }

    func testDeletingYourVoiceReview() {
        open(joined: true, with: ["-pair"])
        press("Say something")
        hold("Hold to talk", for: 1)
        allowIfAsked()
        hold("Hold to talk", for: 3)
        see("Say it again")
        press("Not now")
        quiet()
        app.buttons["Hear yourself"].firstMatch.press(forDuration: 0.8)
        press("Take it back")
        see("Taken back")
        gone("Say it again")
    }

    func testAnOlderServerNeverPretends() {
        open(joined: true, with: ["-oldserver"])
        readWords()
        choose("Report this review", from: "Report or hide Cam's review")
        see("That doesn't work yet")
        see("ok this is SO spicy")
        close()
        choose("Report this dish", from: "Report or hide Ben's dish")
        see("Reported and hidden")
        gone("Caramel Banana Croffle")
    }

    func testUnkindWordsComeBackToYou() {
        open(joined: true)
        review("so rude")
        see("Let's keep it kind")
        XCTAssertEqual(app.textFields["Your review"].value as? String, "so rude")
    }
}
