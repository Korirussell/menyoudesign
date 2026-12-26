import XCTest

class Diner: XCTestCase {
    let app = XCUIApplication()

    override func setUp() {
        continueAfterFailure = false
    }

    func open(joined: Bool = false, alone: Bool = false, dark: Bool = false, with wishes: [String] = [], expecting sight: String = "Maple Street") {
        app.launchArguments = ["-sample"] + (joined ? ["-joined"] : []) + (alone ? ["-alone"] : []) + (dark ? ["-dark"] : []) + wishes
        app.launch()
        if joined {
            see(sight)
            sleep(1)
        }
    }

    func hold(_ name: String, for seconds: Double, shooting shot: String? = nil) {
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

    var home: XCUIApplication { XCUIApplication(bundleIdentifier: "com.apple.springboard") }
    var icon: XCUIElement { home.icons["MenYou"].firstMatch }

    func placeWidget() {
        XCTAssertTrue(icon.waitForExistence(timeout: 20), "MenYou isn't on the home screen")
        for _ in 0..<4 where !icon.isHittable { home.swipeLeft() }
        if icon.value as? String == "Widget" { return }
        icon.press(forDuration: 1.2)
        let choice = home.buttons["Small widget"].firstMatch
        XCTAssertTrue(choice.waitForExistence(timeout: 20), "no small widget")
        choice.tap()
    }

    func tapWidget(x: Double, y: Double) { icon.coordinate(withNormalizedOffset: CGVector(dx: x, dy: y)).tap() }

    var plate: XCUICoordinate { app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.43)) }

    func quiet() {
        _ = app.buttons["Stop"].firstMatch.waitForExistence(timeout: 5)
        XCTAssertTrue(app.buttons["Stop"].firstMatch.waitForNonExistence(timeout: 30), "still talking")
    }

    func teach(_ name: String) {
        hold("Hold and say \(name)", for: 0.8, shooting: name == "ba" ? "voice-1-holding" : nil)
        let taught = NSPredicate(format: "value == 'recorded'")
        wait(for: [expectation(for: taught, evaluatedWith: app.buttons["Hold and say \(name)"].firstMatch)], timeout: 10)
    }

    func teachAll(from button: String) {
        scroll(to: app.buttons[button].firstMatch)
        press(button)
        ["ba", "ki", "mo"].forEach(teach)
        press("Keep these sounds")
    }

    func skipTeaching() { if app.buttons["Skip, use the house voice"].firstMatch.waitForExistence(timeout: 10) { app.buttons["Skip, use the house voice"].firstMatch.tap() } }

    func skipNudge() { if app.buttons["Not now"].firstMatch.waitForExistence(timeout: 8) { app.buttons["Not now"].firstMatch.tap() } }

    func shown(_ name: String) -> XCUIElement {
        let all = app.buttons.matching(identifier: name)
        XCTAssertTrue(all.firstMatch.waitForExistence(timeout: 20), "no button \(name)")
        return all.allElementsBoundByIndex.first(where: \.isHittable) ?? all.firstMatch
    }

    func press(_ name: String) { shown(name).tap() }

    func readWords() {
        quiet()
        plate.press(forDuration: 0.8)
        see("everything said")
    }

    func openRecorder() {
        press("Use your real voice")
        XCTAssertTrue(app.buttons["Record"].firstMatch.waitForExistence(timeout: 10), "no recorder")
    }

    func talk(for seconds: Double, shooting name: String? = nil) {
        openRecorder()
        press("Record")
        if !app.buttons["Stop recording"].firstMatch.waitForExistence(timeout: 2) { allowIfAsked() }
        XCTAssertTrue(app.buttons["Stop recording"].firstMatch.waitForExistence(timeout: 10), "never started recording")
        usleep(UInt32(seconds * 1_000_000))
        if let name { shoot(name) }
        app.buttons["Stop recording"].firstMatch.tap()
        see("Drag the wave")
    }

    func close() {
        app.buttons["Close"].firstMatch.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.3)).tap()
        XCTAssertTrue(app.buttons["Close"].firstMatch.waitForNonExistence(timeout: 5), "the sheet stayed")
    }

    func review(_ words: String) {
        press("comments")
        type(words, into: "Your review")
        press("Send")
    }

    func allowIfAsked() {
        let allow = home.alerts.buttons["Allow"]
        if allow.waitForExistence(timeout: 4) { allow.tap() }
        if allow.waitForExistence(timeout: 1) { allow.tap() }
    }

    func type(_ words: String, into field: String) {
        let box = app.descendants(matching: .any).matching(NSPredicate(format: "(label == %@ OR placeholderValue == %@) AND (elementType == %d OR elementType == %d)", field, field, XCUIElement.ElementType.textField.rawValue, XCUIElement.ElementType.textView.rawValue)).firstMatch
        XCTAssertTrue(box.waitForExistence(timeout: 20), "no field \(field)")
        box.tap()
        if !app.keyboards.firstMatch.waitForExistence(timeout: 10) { box.tap() }
        box.typeText(words)
    }

    func see(_ words: String) {
        XCTAssertTrue(app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", words)).firstMatch.waitForExistence(timeout: 20), "never saw \(words)")
    }

    func snapDish() {
        press("Post a dish")
        press("Take photo")
        see("Porcelain · swipe to change")
    }

    func postIt() {
        if app.keyboards.firstMatch.exists { app.keyboards.buttons["Done"].firstMatch.tap() }
        press("Next")
        press("Skip the story and post")
    }

    func swipePlate(from start: Double, to end: Double) {
        app.coordinate(withNormalizedOffset: CGVector(dx: start, dy: 0.3)).press(forDuration: 0.02, thenDragTo: app.coordinate(withNormalizedOffset: CGVector(dx: end, dy: 0.3)), withVelocity: .fast, thenHoldForDuration: 0)
    }

    func kept(_ photo: XCUIElement) -> Int { Int((photo.value as? String ?? "").prefix { $0.isNumber }) ?? -1 }

    func drag(_ photo: XCUIElement, from: (Double, Double), to: (Double, Double)) {
        let start = photo.coordinate(withNormalizedOffset: CGVector(dx: from.0, dy: from.1))
        if from == to { start.tap() } else { start.press(forDuration: 0.05, thenDragTo: photo.coordinate(withNormalizedOffset: CGVector(dx: to.0, dy: to.1)), withVelocity: .slow, thenHoldForDuration: 0.1) }
    }

    func gone(_ words: String) {
        let found = app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", words)).firstMatch
        XCTAssertTrue(found.waitForNonExistence(timeout: 20), "still there: \(words)")
    }

    func scroll(to thing: XCUIElement) {
        for _ in 0..<8 where !(thing.exists && thing.isHittable) { app.swipeUp(velocity: 500) }
        XCTAssertTrue(thing.exists && thing.isHittable, "never reached \(thing)")
    }

    func shoot(_ name: String) {
        let shot = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        shot.name = name
        shot.lifetime = .keepAlways
        add(shot)
    }
}
