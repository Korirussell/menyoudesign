import XCTest

final class Tables: Diner {
    func testNoThingCoversAFace() {
        open(joined: true, with: ["-fullday", "-seats"])
        let result = app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH 'SEATS'")).firstMatch
        XCTAssertTrue(result.waitForExistence(timeout: 60))
        XCTAssertTrue(result.label.contains("squeezed 0"), result.label)
    }

    func testTheCookSpeaksFirstButOnlyOnce() {
        open(joined: true, with: ["-fullday"])
        XCTAssertTrue(app.buttons["Stop"].waitForExistence(timeout: 10), "Ben never spoke")
        XCTAssertTrue(app.buttons["Hear everyone"].waitForExistence(timeout: 20))
        app.swipeUp(velocity: .fast)
        app.swipeDown(velocity: .fast)
        XCTAssertFalse(app.buttons["Stop"].waitForExistence(timeout: 4), "Ben said it twice")
    }
}
