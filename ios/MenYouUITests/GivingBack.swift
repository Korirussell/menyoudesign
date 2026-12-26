import XCTest

final class GivingBack: Diner {
    private func watch(_ wishes: String..., until throwers: Int) {
        open(joined: true, with: wishes + ["-watchthrows"])
        let tally = app.staticTexts.matching(NSPredicate(format: "label CONTAINS 'gave it back'")).firstMatch
        XCTAssertTrue(tally.waitForExistence(timeout: 10))
        let enough = NSPredicate { it, _ in (Int((it as? XCUIElement)?.label.prefix { $0.isNumber } ?? "") ?? 0) >= throwers }
        XCTAssertEqual(XCTWaiter().wait(for: [expectation(for: enough, evaluatedWith: tally)], timeout: 45), .completed, tally.label)
        sleep(1)
        shoot("back " + wishes.joined().filter(\.isLetter))
        XCTAssertEqual(tally.label, "\(throwers) gave it back, 0 outside, 0 still open")
    }

    func testEverySeatGivesItBack() { watch("-crash", "-wait", "3", "-guests", "7", until: 6) }
    func testADrinkGoesBackInTheGlass() { watch("-crash", "-wait", "3", "-raced", "f12", until: 5) }
    func testAFullDayGivesItBack() { watch("-fullday", until: 3) }
}
