import XCTest

final class CoreLoop: XCTestCase {
    private let app = XCUIApplication()

    override func setUp() {
        continueAfterFailure = false
        addUIInterruptionMonitor(withDescription: "permissions") { alert in
            for name in ["OK", "Allow"] where alert.buttons[name].exists { alert.buttons[name].tap(); return true }
            return false
        }
    }

    func testAFriendJoinsPostsChompsAndReviews() {
        app.launchArguments = ["-sample"]
        app.launch()
        type("SAMPLE", into: "Group code")
        shoot("1-code")
        press("Find my group")
        press("I'm 18 or older and I agree")
        shoot("2-agree")
        press("Next: your name")
        type("Ana", into: "Your name")
        press("Next: your face")
        app.tap()
        press("Use a drawn face for now")
        press("mango hat")
        shoot("3-chef")
        press("That's my chef")
        see("Caramel Banana Croffle")
        sleep(2)
        shoot("4-feed")
        press("Play all")
        usleep(900_000)
        shoot("5-talking")
        press("Stop")
        press("Chomp")
        usleep(500_000)
        shoot("6-chomp")
        see("Bitten")
        press("Type a review")
        type("so crispy! 10/10", into: "Your review")
        shoot("7-typing")
        press("Post review")
        see("Hold to redo")
        press("Not now")
        shoot("8-reviewed")
        app.buttons["Hold to redo"].firstMatch.press(forDuration: 1)
        app.tap()
        let holding = expectation(description: "held")
        DispatchQueue.global().asyncAfter(deadline: .now() + 2.5) { self.shoot("9-recording"); holding.fulfill() }
        app.buttons["Hold to redo"].firstMatch.press(forDuration: 4)
        wait(for: [holding], timeout: 10)
        press("Post a dish")
        shoot("10-snap")
        press("Take photo")
        type("Midnight croffle", into: "Dish name")
        app.swipeDown()
        shoot("11-ready")
        press("Post it")
        see("on the menu!")
        shoot("12-done")
        press("Back to feed")
        see("Midnight croffle")
        press("You")
        shoot("13-you")
    }

    func testTheLiveKitchenAnswers() {
        app.launch()
        if app.buttons["You"].waitForExistence(timeout: 5) { return }
        type("ZZZZZZ", into: "Group code")
        press("Find my group")
        see("That code doesn't match a group")
    }

    private func press(_ name: String) {
        let button = app.buttons[name].firstMatch
        XCTAssertTrue(button.waitForExistence(timeout: 20), "no button \(name)")
        button.tap()
    }

    private func type(_ words: String, into field: String) {
        let box = app.textFields[field].firstMatch
        XCTAssertTrue(box.waitForExistence(timeout: 20), "no field \(field)")
        box.tap()
        box.typeText(words)
    }

    private func see(_ words: String) {
        XCTAssertTrue(app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", words)).firstMatch.waitForExistence(timeout: 20), "never saw \(words)")
    }

    private func shoot(_ name: String) {
        let shot = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        shot.name = name
        shot.lifetime = .keepAlways
        add(shot)
    }
}
