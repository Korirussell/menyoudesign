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
}
