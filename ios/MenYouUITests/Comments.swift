import XCTest

final class Comments: Diner {
    private func openFull(dark: Bool = false) {
        open(joined: true, dark: dark, with: ["-friends", "-fullday"], expecting: "MenYou")
        quiet()
    }

    private func count(_ heart: XCUIElement) -> Int { Int((heart.value as? String ?? "").prefix { $0.isNumber }) ?? -1 }

    func testTheRowUnderTheDish() {
        openFull()
        shoot("say 1 row")
        XCTAssertTrue(shown("comments").label.hasPrefix("5 comments"), shown("comments").label)
        let newest = shown("newest words")
        XCTAssertTrue(newest.label.contains("COME OVER"), newest.label)
        XCTAssertGreaterThanOrEqual(shown("Chomp").frame.height, 44)
        newest.tap()
        see("everything said")
        sleep(1)
        shoot("say 2 page")
        app.swipeUp()
        shoot("say 3 further")
        close()
        press("comments")
        see("everything said")
    }

    func testEatAComment() {
        openFull()
        press("comments")
        let heart = app.buttons["eat review:f1:cam"].firstMatch
        XCTAssertTrue(heart.waitForExistence(timeout: 10))
        let before = count(heart)
        XCTAssertTrue(heart.label.hasPrefix("Eat Cam"), heart.label)
        heart.tap()
        wait(for: [expectation(for: NSPredicate(format: "label BEGINSWITH 'Put back'"), evaluatedWith: heart)], timeout: 10)
        XCTAssertEqual(count(heart), before + 1)
        app.buttons["eat story:f1"].firstMatch.tap()
        app.buttons["eat comeback:f1-cam-1"].firstMatch.tap()
        sleep(1)
        shoot("say 4 eaten")
        heart.tap()
        wait(for: [expectation(for: NSPredicate(format: "label BEGINSWITH 'Eat Cam'"), evaluatedWith: heart)], timeout: 10)
        XCTAssertEqual(count(heart), before)
        close()
        press("comments")
        sleep(1)
        XCTAssertTrue(app.buttons["eat story:f1"].firstMatch.label.hasPrefix("Put back"))
    }

    func testReplyAndHear() {
        openFull()
        press("comments")
        press("Hear Cam's review")
        press("Stop")
        app.buttons["reply cam"].firstMatch.tap()
        see("replying to")
        type("that's gravity", into: "Your reply")
        shoot("say 5 replying")
        press("Send")
        see("that's gravity")
        see("everything said")
        sleep(1)
        shoot("say 6 replied")
        XCTAssertFalse(app.buttons.matching(NSPredicate(format: "identifier BEGINSWITH 'eat comeback' AND label BEGINSWITH 'Eat you'")).firstMatch.exists)
        type("save me a bite", into: "Your review")
        press("Send")
        see("Your head's on their plate")
        gone("everything said")
        see("you said something")
    }

    func testTheOldServerHasNoHearts() {
        open(joined: true)
        press("comments")
        see("everything said")
        XCTAssertFalse(app.buttons.matching(NSPredicate(format: "identifier BEGINSWITH 'eat '")).firstMatch.exists)
        sleep(1)
        shoot("say 7 no hearts")
    }

    func testCommentsWithTheLightsOff() {
        openFull(dark: true)
        shoot("say 8 dark row")
        press("comments")
        sleep(1)
        shoot("say 9 dark page")
    }

    func testTheBubbleOpensOnTheFirstTap() {
        for _ in 0..<5 {
            openFull()
            press("comments")
            see("everything said")
        }
    }
}
