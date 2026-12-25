import XCTest

final class Drinks: Diner {
    private func reachTheTea() {
        open(joined: true, with: ["-fullday"])
        quiet()
        for _ in 0..<8 where !(app.buttons["Sip"].firstMatch.exists && app.buttons["Sip"].firstMatch.isHittable) { app.swipeUp(velocity: .fast); usleep(500_000) }
        quiet()
    }

    func testADrinkIsSipped() {
        reachTheTea()
        see("3 of 6 sipped")
        press("Sip")
        see("4 of 6 sipped")
        see("Sipped")
        sleep(2)
        shoot("sipped")
        skipNudge()
        press("Sipped")
        see("One sip each")
    }

    func testHoldToChug() {
        reachTheTea()
        app.buttons["Sip"].firstMatch.press(forDuration: 1.3)
        see("4 of 6 sipped")
        shoot("chug")
    }

    func testPostingADrink() {
        open(joined: true)
        snapDish()
        XCTAssertTrue(shown("Food").isSelected, "a croffle is food")
        press("Drink")
        XCTAssertTrue(shown("Drink").isSelected)
        shoot("food or drink")
        type("Croffle shake", into: "Dish name")
        postIt()
        see("no sips yet")
        shoot("posted a drink")
    }
}
