import XCTest

final class CoreLoop: XCTestCase {
    private let app = XCUIApplication()

    override func setUp() {
        continueAfterFailure = false
    }

    func testAFriendJoins() {
        open()
        type("SAMPLE", into: "Group code")
        shoot("1-code")
        press("Find my group")
        press("I'm 18 or older and I agree")
        shoot("2-agree")
        press("Next: your name")
        type("Ana", into: "Your name")
        press("Next: your face")
        shoot("face 1 guide")
        press("Snap 1 of 2: mouth closed")
        press("Snap 2 of 2: mouth open")
        see("hello, chef")
        sleep(1)
        press("mango hat")
        shoot("3-chef")
        press("That's my chef")
        see("Friends' food, right on your home screen")
        sleep(1)
        for step in 1...3 {
            shoot("widget step \(step)")
            sleep(3)
        }
        press("Not now")
        see("Want to know when friends answer?")
        press("Not now")
        see("Caramel Banana Croffle")
        sleep(2)
        shoot("4-feed")
        press("You")
        shoot("5-you")
        press("Widget on your home screen, Show me how")
        press("Go do it")
        see("Swipe up to your home screen")
    }

    func testTheFirstDishBringsUpTheWidgetThenNotifications() {
        open(joined: true, alone: true)
        press("Post a dish")
        press("Take photo")
        type("Lonely croffle", into: "Dish name")
        press("Post it")
        press("Back to feed")
        see("See who chomps it, right on your home screen")
        shoot("1-widget")
        press("Not now")
        see("Want to know when friends answer?")
        shoot("2-push")
    }

    func testAVoiceReviewCanBeTakenBack() {
        open(joined: true)
        press("Review")
        hold("Hold to talk", for: 1)
        allowIfAsked()
        hold("Hold to talk", for: 3.5)
        press("Hear it")
        usleep(700_000)
        shoot("1-hearing")
        press("Undo")
        see("Taken back · nobody heard it")
        gone("Your review goes out")
        sleep(6)
        XCTAssertFalse(app.buttons["Redo review"].exists)
        press("Review")
        hold("Hold to talk", for: 3)
        see("Your review goes out in a sec")
        shoot("2-waiting")
        XCUIDevice.shared.press(.home)
        app.activate()
        see("Redo review")
        gone("Your review goes out")
        shoot("3-sent")
    }

    func testAFriendChompsAndReviews() {
        open(joined: true)
        press("Play all")
        usleep(900_000)
        shoot("1-talking")
        press("Stop")
        press("Chomp")
        usleep(500_000)
        shoot("2-chomp")
        see("Chomped")
        press("Review")
        shoot("3-review")
        press("More lines")
        app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Roast it'")).firstMatch.tap()
        type(" 10/10", into: "Your review")
        shoot("4-typing")
        press("Post review")
        press("Not now")
        press("Redo review")
        hold("Hold to talk", for: 1)
        allowIfAsked()
        hold("Hold to talk", for: 4, shooting: "5-recording")
        see("Your head's on their plate")
        see("Redo review")
    }

    func testAFriendDevoursAndTalksWithTheirMouthFull() {
        open(joined: true)
        app.buttons["Chomp"].firstMatch.press(forDuration: 0.8)
        see("Nibble")
        shoot("1-sizes")
        press("Devour")
        see("talk with your mouth full")
        shoot("2-mouth-full")
        hold("Hold to talk", for: 1)
        allowIfAsked()
        gone("talk with your mouth full")
        scroll(to: app.buttons["Chomp"].firstMatch)
        app.buttons["Chomp"].firstMatch.doubleTap()
        see("talk with your mouth full")
        hold("Hold to talk", for: 4, shooting: "3-recording")
        see("Your head's on their plate")
    }

    func testTheCookSwatsAndThePlateGetsCleaned() {
        open(joined: true)
        let swat = app.buttons["Swat Ben off your plate"]
        scroll(to: swat)
        shoot("1-munching")
        swat.tap()
        usleep(250_000)
        shoot("2-swat")
        gone("Swat Ben off your plate")
        see("Swat Cam off your plate")
        scroll(to: app.staticTexts["Almost gone pancakes"])
        app.swipeUp(velocity: 300)
        app.buttons.matching(identifier: "Chomp").allElementsBoundByIndex.last!.tap()
        see("Clean plate · everyone chomped")
        sleep(3)
        shoot("3-clean")
    }

    func testFriendsGoBackAndForth() {
        open(joined: true)
        see("you asked for it")
        shoot("1-thread")
        let answer = app.buttons["comeback cam"].firstMatch
        scroll(to: answer)
        answer.tap()
        see("Comeback to Ben")
        shoot("2-sheet")
        type("no regrets", into: "Your comeback")
        press("Send")
        see("no regrets")
        see("Change comeback")
        shoot("3-sent")
        answer.tap()
        see("You said: no regrets")
        hold("Hold to talk · 5 sec", for: 3, shooting: "4-talking")
        allowIfAsked()
        gone("no regrets")
        see("Change comeback")
        answer.tap()
        press("Remove")
        gone("Change comeback")
        press("Play all")
        shoot("5-playing")
        press("Stop")
    }

    func testAFriendPosts() {
        open(joined: true)
        press("Post a dish")
        shoot("1-snap")
        press("Take photo")
        see("Porcelain · swipe to change")
        for name in ["Paper plate", "Diner", "Cafeteria tray", "Tin foil", "Fancy", "Just the photo"] {
            swipePlate(from: 0.85, to: 0.15)
            see(name)
            shoot("plate " + name)
        }
        swipePlate(from: 0.15, to: 0.85)
        see("Fancy")
        type("Midnight croffle", into: "Dish name")
        sleep(1)
        shoot("2-ready")
        XCTAssertLessThanOrEqual(app.textFields["Dish name"].frame.maxY, app.buttons["Post it"].frame.minY)
        press("Post it")
        see("on the menu!")
        shoot("3-done")
        press("Add stickers")
        press("Add egg")
        press("Add heart")
        let egg = app.buttons["egg sticker"].firstMatch
        egg.press(forDuration: 0.1, thenDragTo: app.buttons["heart sticker"].firstMatch)
        shoot("4-stickers")
        app.buttons["heart sticker"].firstMatch.tap()
        press("Done")
        press("Back to feed")
        see("Midnight croffle")
        see("Change stickers")
        shoot("5-feed")
    }

    func testAFriendPullsTheLightCord() {
        open(joined: true)
        let cord = app.buttons["Lights"].firstMatch
        XCTAssertEqual(cord.value as? String, "on")
        XCTAssertGreaterThanOrEqual(cord.frame.width, 44)
        XCTAssertGreaterThanOrEqual(cord.frame.height, 44)
        let bright = brightness()
        shoot("1-on")
        cord.tap()
        sleep(1)
        XCTAssertEqual(cord.value as? String, "off")
        XCTAssertLessThan(brightness(), bright / 2)
        shoot("2-off")
        let knob = cord.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
        knob.press(forDuration: 0.05, thenDragTo: knob.withOffset(CGVector(dx: 0, dy: 60)), withVelocity: .slow, thenHoldForDuration: 0.2)
        sleep(1)
        XCTAssertEqual(cord.value as? String, "on")
        XCTAssertGreaterThan(brightness(), bright * 0.9)
        cord.tap()
        sleep(1)
        app.terminate()
        app.launchArguments.append("-kept")
        app.launch()
        see("Maple Street")
        sleep(1)
        XCTAssertEqual(cord.value as? String, "off")
        XCTAssertLessThan(brightness(), bright / 2)
        shoot("3-reopened")
    }

    func testAnEveningWithTheLightsOff() { tour(dark: true) }
    func testADayWithTheLightsOn() { tour(dark: false) }

    private func tour(dark: Bool) {
        open(joined: true, dark: dark)
        sleep(1)
        shoot("01-feed")
        press("Play all")
        usleep(900_000)
        shoot("02-playing")
        press("Stop")
        app.buttons["Chomp"].firstMatch.press(forDuration: 0.8)
        see("Nibble")
        shoot("03-bite sizes")
        press("Devour")
        usleep(600_000)
        shoot("03-chomp")
        see("talk with your mouth full")
        shoot("03-mouth full")
        press("Review")
        sleep(1)
        shoot("04-review")
        app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Roast it'")).firstMatch.tap()
        press("Post review")
        see("Not now")
        shoot("04-push")
        press("Not now")
        press("Redo review")
        hold("Hold to talk", for: 1)
        allowIfAsked()
        hold("Hold to talk", for: 4, shooting: "05-recording")
        sleep(1)
        shoot("06-sending")
        gone("goes out in a sec")
        let answer = app.buttons["comeback cam"].firstMatch
        scroll(to: answer)
        shoot("07-threads")
        answer.tap()
        see("Comeback to Ben")
        shoot("08-comeback")
        app.swipeDown(velocity: .fast)
        press("Post a dish")
        sleep(1)
        shoot("09-camera")
        press("Take photo")
        see("Porcelain · swipe to change")
        shoot("10-posting")
        press("Fix cut-out")
        sleep(1)
        shoot("11-fix")
        press("Done")
        for name in ["Paper plate", "Diner", "Cafeteria tray", "Tin foil", "Fancy"] {
            swipePlate(from: 0.85, to: 0.15)
            see(name)
            shoot("12-plate " + name)
        }
        type("Night croffle", into: "Dish name")
        press("Post it")
        see("on the menu!")
        shoot("13-done")
        press("Add stickers")
        press("Add egg")
        press("Add moon")
        press("Add steam")
        shoot("14-stickers")
        press("Done")
        press("Back to feed")
        scroll(to: app.buttons["Swat Ben off your plate"])
        shoot("14-munching")
        scroll(to: app.staticTexts["Almost gone pancakes"])
        app.swipeUp(velocity: 300)
        app.buttons.matching(identifier: "Chomp").allElementsBoundByIndex.last!.tap()
        see("Clean plate · everyone chomped")
        sleep(3)
        shoot("14-clean plate")
        press("You")
        sleep(1)
        shoot("15-you")
        press("Leave and delete everything")
        see("Leave the test?")
        shoot("16-leave")
        press("Stay")
        press("Widget on your home screen, Show me how")
        for step in 1...3 {
            shoot("17-widget step \(step)")
            sleep(3)
        }
        press("Not now")
        press("Snap your face again")
        sleep(1)
        shoot("18-face")
        press("Snap 1 of 2: mouth closed")
        press("Snap 2 of 2: mouth open")
        see("hello, chef")
        sleep(1)
        shoot("19-chef")
        press("Keep this face")
        press("You")
        press("Leave and delete everything")
        press("Delete everything")
        see("What's your group code?")
        shoot("20-code")
        type("SAMPLE", into: "Group code")
        press("Find my group")
        press("I'm 18 or older and I agree")
        shoot("21-agree")
        press("Next: your name")
        sleep(1)
        shoot("22-name")
    }

    private func brightness() -> Double {
        guard let page = XCUIScreen.main.screenshot().image.cgImage else { return -1 }
        var dot = [UInt8](repeating: 0, count: 4)
        CGContext(data: &dot, width: 1, height: 1, bitsPerComponent: 8, bytesPerRow: 4, space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)?.draw(page, in: CGRect(x: 0, y: 0, width: 1, height: 1))
        return Double(dot[0])
    }

    func testAFriendFixesACutOut() {
        open(joined: true)
        press("Post a dish")
        press("Take photo")
        see("Porcelain · swipe to change")
        shoot("1-messy")
        press("Fix cut-out")
        let photo = app.images["Your photo"].firstMatch
        XCTAssertTrue(photo.waitForExistence(timeout: 20))
        let start = kept(photo)
        shoot("2-fixer")
        drag(photo, from: (0.93, 0.25), to: (0.93, 0.25))
        XCTAssertGreaterThan(kept(photo), start)
        shoot("3-tray-added")
        press("Undo")
        XCTAssertEqual(kept(photo), start)
        press("Erase")
        drag(photo, from: (0.5, 0.6), to: (0.5, 0.75))
        XCTAssertLessThan(kept(photo), start)
        shoot("4-erased")
        press("Undo")
        XCTAssertEqual(kept(photo), start)
        photo.pinch(withScale: 2, velocity: 2)
        XCTAssertEqual(kept(photo), start)
        shoot("5-zoomed")
        press("Erase")
        drag(photo, from: (0.33, 0.24), to: (0.33, 0.34))
        press("Start over")
        XCTAssertEqual(kept(photo), start)
        drag(photo, from: (0.33, 0.24), to: (0.33, 0.33))
        shoot("6-cable-gone")
        press("Done")
        see("Porcelain · swipe to change")
        sleep(1)
        shoot("7-clean")
        type("Tidy croffle", into: "Dish name")
        press("Post it")
        press("Back to feed")
        see("Tidy croffle")
        shoot("8-posted")
    }

    func testAFriendChompsFromTheWidget() {
        open(joined: true)
        see("Caramel Banana Croffle")
        XCUIDevice.shared.press(.home)
        placeWidget()
        sleep(4)
        shoot("1-fresh")
        tapWidget(x: 0.73, y: 0.74)
        sleep(3)
        shoot("2-chomped")
        XCTAssertFalse(home.buttons["Chomp"].exists)
        tapWidget(x: 0.5, y: 0.3)
        XCTAssertTrue(app.wait(for: .runningForeground, timeout: 20))
        see("Caramel Banana Croffle")
        shoot("3-opened")
    }

    func testTheLiveKitchenAnswers() {
        app.launch()
        if app.buttons["You"].waitForExistence(timeout: 5) { return }
        type("ZZZZZZ", into: "Group code")
        press("Find my group")
        see("That code doesn't match a group")
    }

    private func open(joined: Bool = false, alone: Bool = false, dark: Bool = false) {
        app.launchArguments = ["-sample"] + (joined ? ["-joined"] : []) + (alone ? ["-alone"] : []) + (dark ? ["-dark"] : [])
        app.launch()
        if joined {
            see("Maple Street")
            sleep(1)
        }
    }

    private func hold(_ name: String, for seconds: Double, shooting shot: String? = nil) {
        let button = app.buttons[name].firstMatch
        XCTAssertTrue(button.waitForExistence(timeout: 20), "no button \(name)")
        let done = expectation(description: "held")
        DispatchQueue.global().asyncAfter(deadline: .now() + seconds * 0.6) {
            if let shot { self.shoot(shot) }
            done.fulfill()
        }
        button.press(forDuration: seconds)
        wait(for: [done], timeout: 10)
    }

    private var home: XCUIApplication { XCUIApplication(bundleIdentifier: "com.apple.springboard") }
    private var icon: XCUIElement { home.icons["MenYou"].firstMatch }

    private func placeWidget() {
        XCTAssertTrue(icon.waitForExistence(timeout: 20), "MenYou isn't on the home screen")
        for _ in 0..<4 where !icon.isHittable { home.swipeLeft() }
        if icon.value as? String == "Widget" { return }
        icon.press(forDuration: 1.2)
        let choice = home.buttons["Small widget"].firstMatch
        XCTAssertTrue(choice.waitForExistence(timeout: 20), "no small widget")
        choice.tap()
    }

    private func tapWidget(x: Double, y: Double) { icon.coordinate(withNormalizedOffset: CGVector(dx: x, dy: y)).tap() }

    private func press(_ name: String) {
        let button = app.buttons[name].firstMatch
        XCTAssertTrue(button.waitForExistence(timeout: 20), "no button \(name)")
        button.tap()
    }

    private func allowIfAsked() {
        let allow = home.alerts.buttons["Allow"]
        if allow.waitForExistence(timeout: 5) { allow.tap() }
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

    private func swipePlate(from start: Double, to end: Double) {
        app.coordinate(withNormalizedOffset: CGVector(dx: start, dy: 0.3)).press(forDuration: 0.02, thenDragTo: app.coordinate(withNormalizedOffset: CGVector(dx: end, dy: 0.3)), withVelocity: .fast, thenHoldForDuration: 0)
    }

    private func kept(_ photo: XCUIElement) -> Int { Int((photo.value as? String ?? "").prefix { $0.isNumber }) ?? -1 }

    private func drag(_ photo: XCUIElement, from: (Double, Double), to: (Double, Double)) {
        let start = photo.coordinate(withNormalizedOffset: CGVector(dx: from.0, dy: from.1))
        if from == to { start.tap() } else { start.press(forDuration: 0.05, thenDragTo: photo.coordinate(withNormalizedOffset: CGVector(dx: to.0, dy: to.1)), withVelocity: .slow, thenHoldForDuration: 0.1) }
    }

    private func gone(_ words: String) {
        let found = app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", words)).firstMatch
        XCTAssertTrue(found.waitForNonExistence(timeout: 20), "still there: \(words)")
    }

    private func scroll(to thing: XCUIElement) {
        for _ in 0..<8 where !(thing.exists && thing.isHittable) { app.swipeUp(velocity: 500) }
        XCTAssertTrue(thing.exists && thing.isHittable, "never reached \(thing)")
    }

    private func shoot(_ name: String) {
        let shot = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        shot.name = name
        shot.lifetime = .keepAlways
        add(shot)
    }
}
