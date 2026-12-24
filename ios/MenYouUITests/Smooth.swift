import XCTest

final class Smooth: Diner {
    func testPagingThroughAFullDay() {
        open(joined: true, with: ["-fullday", "-meter"])
        for _ in 0..<10 { app.swipeUp(velocity: .fast) }
        for _ in 0..<4 { app.swipeDown(velocity: .fast) }
        shoot("paged")
        press("See the whole table")
        see("Midnight smash burger, by Ben")
        press("Back to one dish")
        see("Post a dish")
    }

    func testAThingComesUpCloseAndGoesBack() {
        open(joined: true, with: ["-fullday"])
        app.swipeUp(velocity: .fast)
        app.swipeUp(velocity: .fast)
        press("See the photo, we ordered two closer")
        see("photo, we ordered two")
        sleep(1)
        shoot("closer")
        press("photo, we ordered two")
        press("See the drink closer")
        sleep(1)
        shoot("drink")
    }

    func testPinchingToTheWholeTableAndBack() {
        open(joined: true, with: ["-fullday"])
        sleep(12)
        app.pinch(withScale: 0.4, velocity: -2)
        XCTAssertTrue(app.buttons["Back to one dish"].waitForExistence(timeout: 5), "pinching in did nothing")
        sleep(1)
        shoot("pinched in")
        app.pinch(withScale: 2.2, velocity: 2)
        XCTAssertTrue(app.buttons["See the whole table"].waitForExistence(timeout: 5), "pinching out did nothing")
        sleep(1)
        shoot("pinched out")
        press("See the whole table")
        sleep(1)
        app.buttons.matching(NSPredicate(format: "label CONTAINS[c] 'ramen'")).firstMatch.tap()
        XCTAssertTrue(app.buttons["See the whole table"].waitForExistence(timeout: 5), "tapping a tile did nothing")
        sleep(1)
        shoot("picked ramen")
    }
}
