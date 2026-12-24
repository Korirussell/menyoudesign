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
        choose("Report this comeback", from: "Report or hide Ben's comeback")
        see("Reported and hidden")
        gone("you asked for it")
        choose("Report this review", from: "Report or hide Cam's review")
        gone("ok this is SO spicy")
        app.swipeDown(velocity: .fast)
        app.swipeDown(velocity: .fast)
        app.buttons["Report or hide Ben's dish"].firstMatch.tap()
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
        choose("Hide this review", from: "Report or hide Dee's review")
        gone("who taught you")
        app.swipeDown(velocity: .fast)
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
        see("Caramel Banana Croffle")
        see("you asked for it")
    }

    func testDeletingYourVoiceReview() {
        open(joined: true, with: ["-pair"])
        press("Review")
        hold("Hold to talk", for: 1)
        allowIfAsked()
        hold("Hold to talk", for: 3)
        see("Redo review")
        press("Not now")
        choose("Delete it", from: "Delete your review")
        see("Review deleted")
        gone("Redo review")
    }

    func testAnOlderServerNeverPretends() {
        open(joined: true, with: ["-oldserver"])
        choose("Report this review", from: "Report or hide Cam's review")
        see("That doesn't work yet")
        see("ok this is SO spicy")
        app.swipeDown(velocity: .fast)
        choose("Report this dish", from: "Report or hide Ben's dish")
        see("Reported and hidden")
        gone("Caramel Banana Croffle")
    }

    func testUnkindWordsComeBackToYou() {
        open(joined: true)
        press("Review")
        type("so rude", into: "Your review")
        press("Post review")
        see("Let's keep it kind")
        XCTAssertEqual(app.textFields["Your review"].value as? String, "so rude")
    }
}
