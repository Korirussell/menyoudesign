import XCTest

final class Posting: Diner {
    private func laid(_ kind: String) -> XCUIElement { app.descendants(matching: .any).matching(identifier: "laid \(kind)").firstMatch }

    private func setEverything() {
        XCTAssertFalse(app.buttons["Add drink"].exists)
        press("Add price")
        press("Snap the receipt instead")
        XCTAssertTrue(app.buttons["Never mind"].waitForExistence(timeout: 20))
        XCTAssertGreaterThanOrEqual(app.buttons["Never mind"].frame.minY, app.frame.height < 700 ? 20 : 50, "the X is behind the status bar")
        press("Take the photo")
        see("did I read that right?")
        XCTAssertEqual(app.textFields["Total"].firstMatch.value as? String, "$13.77")
        XCTAssertEqual(app.textFields["Place on the receipt"].firstMatch.value as? String, "Juniper Cafe")
        shoot("receipt read")
        press("Put it on the table")
        XCTAssertTrue(laid("receipt").waitForExistence(timeout: 20))
        press("Add place")
        shoot("place sheet")
        press("It's homemade")
        XCTAssertTrue(laid("place").waitForExistence(timeout: 20))
        press("Add photo")
        sleep(1)
        shoot("photo sheet")
        press("Take one now")
        press("Take the photo")
        XCTAssertTrue(laid("photo").waitForExistence(timeout: 20))
    }

    func testSetTheWholeTableAndTypeAStory() {
        open(joined: true)
        snapDish()
        shoot("post-1-empty")
        setEverything()
        type("Matcha morning", into: "Dish name")
        shoot("post-2-naming")
        app.keyboards.buttons["Done"].firstMatch.tap()
        sleep(1)
        shoot("post-3-table")
        press("Next")
        sleep(1)
        shoot("post-4-story")
        type("made this at 7am, no regrets", into: "Your story")
        press("Hear it")
        see("made this at 7am")
        sleep(1)
        shoot("post-5-told")
        press("Post it")
        see("Matcha morning")
        skipNudge()
        sleep(1)
        shoot("post-6-feed")
        XCTAssertTrue(app.buttons["Hear everyone"].firstMatch.exists)
        for thing in ["See the receipt, Juniper Cafe, $13.77 closer", "See the place, homemade closer"] { XCTAssertTrue(app.buttons[thing].firstMatch.exists, thing) }
        app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'See the photo'")).firstMatch.tap()
        see("Only your group can see this photo")
        sleep(1)
        shoot("post-7-photo")
        press("Take it off the table")
        see("It's off the table")
        XCTAssertFalse(app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'See the photo'")).firstMatch.exists)
    }

    func testDragAndTakeThingsOff() {
        open(joined: true)
        snapDish()
        press("Add price")
        type("14", into: "how much was it?")
        if app.keyboards.firstMatch.exists { XCTAssertLessThanOrEqual(app.buttons["Add it"].firstMatch.frame.maxY, app.keyboards.firstMatch.frame.minY, "the keyboard covers the sheet") }
        press("Add it")
        let bill = laid("receipt")
        XCTAssertTrue(bill.waitForExistence(timeout: 20))
        see("$14")
        let before = bill.frame
        bill.press(forDuration: 0.05, thenDragTo: app.buttons["Add photo"].firstMatch)
        sleep(1)
        XCTAssertGreaterThan(bill.frame.midX, before.midX + 60)
        shoot("post-dragged")
        bill.tap()
        press("Take it off")
        XCTAssertTrue(bill.waitForNonExistence(timeout: 5))
    }

    func testTellItOutLoud() {
        open(joined: true)
        snapDish()
        press("Next")
        hold("Hold to talk", for: 0.4)
        allowIfAsked()
        hold("Hold to talk", for: 3, shooting: "post-recording")
        see("Say it again")
        shoot("post-voice told")
        press("Post it")
        see("On the menu!")
        skipNudge()
        XCTAssertTrue(app.buttons["Hear everyone"].firstMatch.waitForExistence(timeout: 10))
    }

    func testUnkindWordsKeepYourPost() {
        open(joined: true)
        snapDish()
        type("rude croffle", into: "Dish name")
        postIt()
        see("Let's keep it kind")
        shoot("post-unkind")
        press("Back")
        sleep(1)
        shoot("post-unkind back")
        press("Next")
        press("Back")
        XCTAssertTrue(app.descendants(matching: .any).matching(NSPredicate(format: "value CONTAINS[c] 'rude croffle'")).firstMatch.waitForExistence(timeout: 10))
    }
}
