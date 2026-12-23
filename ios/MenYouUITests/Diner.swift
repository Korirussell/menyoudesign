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

    func press(_ name: String) {
        let button = app.buttons[name].firstMatch
        XCTAssertTrue(button.waitForExistence(timeout: 20), "no button \(name)")
        button.tap()
    }

    func allowIfAsked() {
        let allow = home.alerts.buttons["Allow"]
        if allow.waitForExistence(timeout: 5) { allow.tap() }
    }

    func type(_ words: String, into field: String) {
        let box = app.textFields[field].firstMatch
        XCTAssertTrue(box.waitForExistence(timeout: 20), "no field \(field)")
        box.tap()
        box.typeText(words)
    }

    func see(_ words: String) {
        XCTAssertTrue(app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS %@", words)).firstMatch.waitForExistence(timeout: 20), "never saw \(words)")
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
