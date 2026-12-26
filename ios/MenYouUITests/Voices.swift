import XCTest

final class Voices: Diner {
    private func signUp() {
        open(with: ["-friends", "-fullday"], expecting: "")
        press("Make my chef")
        press("I'm 18 or older")
        press("I agree to the test's rules")
        press("Next: your name")
        type("Ana", into: "Your name")
        type("ana_cooks", into: "Username")
        press("Next: your face")
        press("Snap 1 of 2: mouth closed")
        press("Snap 2 of 2: mouth open")
        press("That's my chef")
    }

    func testTeachThenReviewThenRemove() {
        signUp()
        see("Teach your chef to talk")
        sleep(1)
        shoot("voice-0-teach")
        ["ba", "ki", "mo"].forEach(teach)
        see("welcome in!")
        shoot("voice-2-taught")
        let slider = app.sliders["How squeaky"].firstMatch
        XCTAssertEqual(slider.value as? String, "45 out of 100")
        slider.adjust(toNormalizedSliderPosition: 0.95)
        shoot("voice-2b-squeaky")
        XCTAssertGreaterThan(squeak(), 80)
        press("Hold and say ba")
        press("That's my voice")
        press("Say something")
        sleep(1)
        shoot("voice-3-typing")
        XCTAssertTrue(app.keyboards.firstMatch.exists, "the keyboard didn't come up")
        app.typeText("ok wait, who taught you THIS??")
        shoot("voice-4-typed")
        press("Send")
        XCTAssertTrue(app.descendants(matching: .any).matching(NSPredicate(format: "identifier == 'bubble' AND label CONTAINS 'taught you THIS'")).firstMatch.waitForExistence(timeout: 20))
        shoot("voice-5-said")
        press("You")
        skipNudge()
        see("Your own three sounds")
        scroll(to: app.buttons["Record your sounds again"].firstMatch)
        XCTAssertGreaterThan(squeak(), 80)
        shoot("voice-6-you")
        press("Record your sounds again")
        sleep(2)
        shoot("voice-7-again")
        press("Back")
        press("You")
        scroll(to: app.buttons["Delete your sounds"].firstMatch)
        press("Delete your sounds")
        sleep(1)
        shoot("voice-8-delete")
        press("Delete my sounds")
        see("The house voice, tuned just for you")
    }

    func testSkipAndTypeTheStory() {
        signUp()
        press("Skip, use the house voice")
        snapDish()
        if app.keyboards.firstMatch.exists { app.keyboards.buttons["Done"].firstMatch.tap() }
        press("Next")
        sleep(1)
        shoot("voice-9-story")
        XCTAssertTrue(app.keyboards.firstMatch.exists, "the keyboard didn't come up")
        app.typeText("grandma's recipe, don't tell her!")
        shoot("voice-10-story-typed")
        press("Hear it")
        sleep(1)
        shoot("voice-11-story-told")
        press("Say it again")
        app.typeText("!")
        press("Post it")
        press("Hear everyone")
        see("grandma's recipe")
    }

    func testTheOldServerHasNoSounds() {
        open(joined: true, with: ["-friends", "-oldserver"], expecting: "MenYou")
        press("You")
        see("The house voice, tuned just for you")
        press("Hear your chef")
        XCTAssertFalse(app.buttons["Record your own sounds"].exists)
        scroll(to: app.sliders["How squeaky"].firstMatch)
        app.sliders["How squeaky"].firstMatch.adjust(toNormalizedSliderPosition: 0.05)
        XCTAssertLessThan(squeak(), 20)
        shoot("voice-12-deep house voice")
    }

    private func squeak() -> Int { Int((app.sliders["How squeaky"].firstMatch.value as? String ?? "").prefix { $0.isNumber }) ?? -1 }
}
