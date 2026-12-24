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
        quiet()
        app.swipeUp(velocity: .fast)
        usleep(600_000)
        app.swipeDown(velocity: .fast)
        sleep(1)
        XCTAssertTrue(app.buttons["Hear Tre"].isHittable, "not back at Ben's")
        let again = app.buttons["Stop"].waitForExistence(timeout: 4)
        shoot("back at ben's")
        XCTAssertFalse(again, "Ben said it twice")
    }
}
