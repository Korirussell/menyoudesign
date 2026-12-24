import XCTest

final class Awkward: Diner {
    func testAFullHouseWithLongNames() {
        open(joined: true, with: ["-crowd"])
        shoot("1-feed")
        press("Hear everyone")
        sleep(1)
        shoot("2-long bubble")
        press("Stop")
        press("Say something")
        type(String(repeating: "WOW ", count: 25), into: "Your review")
        shoot("3-review")
        XCTAssertEqual((app.textFields["Your review"].value as? String)?.utf16.count, 80)
        close()
        readWords()
        app.swipeUp()
        sleep(1)
        shoot("4-all reviews")
        close()
        press("Post a dish")
        press("Take photo")
        press("Post it")
        see("Now on 7 friends' feeds")
        sleep(1)
        shoot("7-done")
        press("Back to feed")
        sleep(2)
        press("Not now")
        sleep(1)
        XCTAssertTrue(app.buttons["Your dish"].firstMatch.isHittable)
        shoot("8-mine without a name")
        press("You")
        sleep(1)
        shoot("9-you")
    }

    func testNoInternetAtTheDoor() {
        open(joined: true, with: ["-offline"], expecting: "Couldn't reach the kitchen")
        shoot("1-closed")
        press("Try again")
        see("No connection. Try again")
        press("You")
        sleep(1)
        shoot("2-you")
        press("Post a dish")
        press("Take photo")
        type("Lost croffle", into: "Dish name")
        press("Post it")
        see("No connection. Try again")
        shoot("3-post failed")
        XCTAssertTrue(app.buttons["Post it"].isEnabled)
    }

    func testTheSignalDrops() {
        open(joined: true, with: ["-dropout"])
        press("Chomp")
        see("No connection. Try again")
        gone("Chomped")
        shoot("1-chomp put back")
        review("nice one")
        see("Your review didn't send")
        shoot("2-review kept")
        press("Try again")
        see("Your review didn't send")
    }

    func testImpatientTaps() {
        open(joined: true, with: ["-slow"])
        let chomp = app.buttons["Chomp"].firstMatch
        chomp.tap(withNumberOfTaps: 4, numberOfTouches: 1)
        see("Chomped")
        press("Post a dish")
        press("Take photo")
        let post = app.buttons["Post it"].firstMatch
        XCTAssertTrue(post.waitForExistence(timeout: 20))
        post.tap(withNumberOfTaps: 3, numberOfTouches: 1)
        shoot("1-posting")
        see("on the menu!")
        press("Back to feed")
        press("Not now")
        sleep(5)
        XCTAssertEqual(app.buttons.matching(identifier: "Your dish").count, 1)
    }

    func testLongEmojiFits() {
        open(joined: true)
        press("Say something")
        type(String(repeating: "🍕", count: 45), into: "Your review")
        XCTAssertEqual((app.textFields["Your review"].value as? String)?.utf16.count, 80)
        shoot("1-pizza")
    }

    func testBigTextAndNoMotion() {
        open(joined: true, with: ["-UIPreferredContentSizeCategoryName", "UICTContentSizeCategoryAccessibilityXXXL", "-crowd"])
        shoot("1-feed")
        press("Say something")
        sleep(1)
        shoot("2-review")
        close()
        readWords()
        shoot("3-words")
        app.buttons["Comeback"].firstMatch.tap()
        sleep(1)
        shoot("3-comeback")
        close()
        press("Post a dish")
        press("Take photo")
        XCTAssertTrue(app.buttons["Post it"].firstMatch.waitForExistence(timeout: 20))
        shoot("4-post")
        press("Post it")
        see("on the menu!")
        shoot("5-done")
        press("Add stickers")
        sleep(1)
        shoot("6-stickers")
        app.swipeDown(velocity: .fast)
        press("Back to feed")
        sleep(3)
        shoot("7-ask")
        press("Not now")
        press("You")
        sleep(1)
        shoot("8-you")
    }

    func testTheMicIsRefused() {
        open(joined: true)
        press("Say something")
        hold("Hold to talk", for: 2)
        refuseIfAsked()
        hold("Hold to talk", for: 2)
        shoot("1-refused")
        type("typed instead", into: "Your review")
        press("Send")
        see("Say it again")
    }

    func testTheCameraIsRefused() {
        open(joined: true, with: ["-nocamera"])
        press("Post a dish")
        refuseIfAsked()
        see("The camera is off")
        shoot("1-dish")
        app.buttons["Back"].firstMatch.tap()
        press("You")
        press("Snap your face again")
        see("The camera is off")
        shoot("2-face")
        press("Use a drawn face for now")
        press("Keep this face")
        see("Snap your face again")
        shoot("3-drawn")
    }

    func testOldRoundFacesNextToCutOuts() {
        for dark in [false, true] {
            let light = dark ? "dark" : "light"
            open(joined: true, dark: dark, with: ["-oldfaces"])
            shoot("1-feed \(light)")
            press("Hear everyone")
            sleep(6)
            shoot("2-talking \(light)")
            press("Stop")
            scroll(to: app.staticTexts["Last night's croffle"].firstMatch)
            shoot("3-munching \(light)")
        }
    }

    func testANotificationWaitsForYourReview() {
        open(joined: true, with: ["-tapped", "d2"])
        press("Say something")
        type("half a thought", into: "Your review")
        see("that dish opens when you're done here")
        shoot("1-review kept")
        XCTAssertEqual(app.textFields["Your review"].value as? String, "half a thought")
        press("Send")
        see("Croffle, the photo")
        sleep(1)
        XCTAssertTrue(app.staticTexts["Croffle, the photo"].firstMatch.isHittable)
        shoot("2-opened after")
    }

    func testANotificationWaitsForYourDish() {
        open(joined: true, with: ["-tapped", "d3"])
        press("Post a dish")
        press("Take photo")
        type("Almost posted", into: "Dish name")
        see("that dish opens when you're done here")
        shoot("1-dish kept")
        press("Post it")
        press("Back to feed")
        press("Not now")
        sleep(1)
        shoot("2-opened after")
        XCTAssertTrue(app.staticTexts["Last night's croffle"].firstMatch.isHittable)
    }

    func testALostAnswerNeverPostsTwice() {
        open(joined: true, with: ["-lostanswer"])
        press("Post a dish")
        press("Take photo")
        press("Post it")
        see("No connection. Try again")
        press("Post it")
        see("on the menu!")
        press("Back to feed")
        sleep(2)
        press("Not now")
        XCTAssertEqual(app.buttons.matching(identifier: "Your dish").count, 1)
    }

    func testALostAnswerNeverReviewsTwice() {
        open(joined: true, with: ["-lostanswer"])
        review("nice one")
        see("Your review didn't send")
        press("Try again")
        see("Say it again")
        gone("Your review didn't send")
    }

    func testLostAnswersNeverMakeASecondPersonOrDish() {
        open(with: ["-lostanswer"])
        makeAChef()
        press("That's my chef")
        see("No connection. Try again")
        shoot("1-join lost")
        press("That's my chef")
        press("Post a dish")
        press("Take photo")
        press("Post it")
        see("No connection. Try again")
        press("Post it")
        see("Now on 4 friends' feeds")
        shoot("2-one of me")
        press("Back to feed")
        press("Not now")
        sleep(1)
        XCTAssertEqual(app.buttons.matching(identifier: "Your dish").count, 1)
        press("You")
        press("Leave and delete everything")
        press("Delete everything")
        see("No connection. Try again")
        press("Delete everything")
        see("What's your group code?")
        shoot("3-out")
    }

    func testAFullGroupStopsYouAtTheDoor() {
        open(with: ["-full"])
        type("SAMPLE", into: "Group code")
        press("Find my group")
        see("That group is full")
        XCTAssertFalse(app.buttons["Next: your name"].exists)
        shoot("1-full")
    }

    func testAHalfDoneJoinSurvivesForceQuitting() {
        open(with: ["-lostanswer"])
        makeAChef()
        press("That's my chef")
        see("No connection. Try again")
        app.terminate()
        open(with: ["-full", "-kept"])
        type("SAMPLE", into: "Group code")
        press("Find my group")
        see("You're joining Maple Street")
    }

    func testTheLastFeedShowsWhileTheServerIsSlow() {
        open(joined: true)
        sleep(2)
        app.terminate()
        app.launchArguments = ["-sample", "-joined", "-kept", "-slow"]
        app.launch()
        XCTAssertTrue(app.staticTexts["Caramel Banana Croffle"].waitForExistence(timeout: 2.5))
        shoot("1-last feed")
        sleep(5)
        press("You")
        press("Leave and delete everything")
        press("Delete everything")
        see("What's your group code?")
        app.terminate()
        app.launch()
        see("Opening the kitchen")
        shoot("2-opening")
        XCTAssertFalse(app.staticTexts["Caramel Banana Croffle"].exists)
        see("Caramel Banana Croffle")
    }

    func testYouReadEverythingAndTickBothToJoin() {
        open(with: ["-UIPreferredContentSizeCategoryName", "UICTContentSizeCategoryAccessibilityXXXL"])
        type("SAMPLE", into: "Group code")
        press("Find my group")
        let next = app.buttons["Next: your name"].firstMatch
        XCTAssertTrue(next.waitForExistence(timeout: 20))
        shoot("1-top")
        XCTAssertFalse(next.isEnabled)
        app.swipeUp()
        sleep(1)
        press("I agree to the test's rules")
        XCTAssertFalse(next.isEnabled)
        press("I'm 18 or older")
        sleep(1)
        shoot("2-ticked")
        XCTAssertTrue(next.isEnabled)
        XCTAssertTrue(next.isHittable)
        see("Privacy and your data")
        next.tap()
        see("What do friends call you?")
    }

    func testAStuckCameraGivesTheButtonsBack() {
        open(joined: true, with: ["-stuckcamera"])
        press("Post a dish")
        press("Take photo")
        press("Take photo")
        see("Hold still, one second")
        see("The camera's still opening")
        press("Take photo")
        see("Looks good?")
    }

    func testStuckNotificationsGiveTheButtonsBack() {
        open(joined: true, with: ["-stuckpush"])
        press("You")
        press("Notifications, Off")
        press("Leave and delete everything")
        press("Delete everything")
        see("Still sending, one second")
        press("Stay")
        see("Notifications didn't turn on")
        press("Snap your face again")
        see("Snap your face")
    }

    func testAFailedReviewStaysWithItsDish() {
        open(joined: true, with: ["-stumble"])
        review("keep me")
        see("Your review didn't send")
        shoot("1-kept")
        app.swipeUp(velocity: .fast)
        sleep(2)
        review("another one")
        see("Your head's on their plate")
        press("Not now")
        app.swipeDown(velocity: .fast)
        sleep(1)
        press("Try again")
        gone("Your review didn't send")
        readWords()
        see("keep me")
    }

    func testAFailedReviewCanBeThrownAway() {
        open(joined: true, with: ["-dropout"])
        review("forget it")
        see("Your review didn't send")
        press("Throw away")
        gone("Your review didn't send")
    }

    private func makeAChef() {
        type("SAMPLE", into: "Group code")
        press("Find my group")
        press("I'm 18 or older")
        press("I agree to the test's rules")
        press("Next: your name")
        type("Ana", into: "Your name")
        press("Next: your face")
        press("Snap 1 of 2: mouth closed")
        press("Snap 2 of 2: mouth open")
        see("hello, chef")
    }

    private func refuseIfAsked() {
        let no = home.alerts.buttons["Don\u{2019}t Allow"]
        if no.waitForExistence(timeout: 5) { no.tap() }
    }
}
