import XCTest

final class VoiceNotes: Diner {
    private func openFull() { open(joined: true, with: ["-fullday", "-friends"]) }
    private func wave(_ clip: String) -> XCUIElement { app.descendants(matching: .any).matching(NSPredicate(format: "identifier BEGINSWITH %@", "wave " + clip)).firstMatch }
    private func place(_ wave: XCUIElement) -> Double { Double((wave.value as? String ?? "").prefix { $0 != " " }) ?? -1 }

    func testTheSqueeze() {
        open(joined: true, with: ["-squeezecheck"])
        let result = app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS 'SQUEEZE'")).firstMatch
        XCTAssertTrue(result.waitForExistence(timeout: 40))
        print(result.label)
        XCTAssertFalse(result.label.contains("BAD") || result.label.contains("failed"), result.label)
        XCTAssertTrue(result.label.contains("player good"), result.label)
    }

    func testAShortNoteIsLeftAlone() {
        openFull()
        press("comments")
        openRecorder()
        shoot("note 1 ready")
        press("Record")
        allowIfAsked()
        press("Stop recording")
        if app.buttons["Redo"].firstMatch.waitForExistence(timeout: 2) { press("Redo") } else { see("too quick, try again") }
        press("Record")
        usleep(1_500_000)
        shoot("note 2 normal voice")
        press("Stop recording")
        see("your normal voice. Drag the wave")
        shoot("note 3 hearing")
        press("Redo")
        see("5 seconds in your normal voice")
        app.buttons["Close the recorder"].firstMatch.tap()
        XCTAssertTrue(app.buttons["Record"].firstMatch.waitForNonExistence(timeout: 5))
        XCTAssertTrue(shown("Use your real voice").isHittable)
    }

    func testItStopsItselfAndSends() {
        openFull()
        press("comments")
        openRecorder()
        press("Record")
        allowIfAsked()
        see("squeaky now")
        shoot("note 4 squeaky")
        see("wrap it up")
        shoot("note 5 wrap it up")
        see("time! ")
        shoot("note 6 squeezed")
        see("seconds squeezed into 4.9")
        let tape = wave("tape")
        tape.coordinate(withNormalizedOffset: CGVector(dx: 0.2, dy: 0.5)).press(forDuration: 0.05, thenDragTo: tape.coordinate(withNormalizedOffset: CGVector(dx: 0.7, dy: 0.5)), withVelocity: .slow, thenHoldForDuration: 0.1)
        press("Send")
        see("Your review goes out in a sec")
        see("Your head's on their plate")
    }

    func testScrubAFriendsNote() {
        openFull()
        app.swipeUp(velocity: .fast)
        see("Strawberry cake")
        sleep(3)
        press("comments")
        let note = wave("")
        scroll(to: note)
        shoot("note 7 a friend's")
        note.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
        sleep(1)
        let middle = place(note)
        XCTAssertGreaterThan(middle, 0.3)
        note.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).press(forDuration: 0.05, thenDragTo: note.coordinate(withNormalizedOffset: CGVector(dx: 0.8, dy: 0.5)), withVelocity: .slow, thenHoldForDuration: 0.1)
        XCTAssertGreaterThan(place(note), middle)
        shoot("note 8 dragged")
        let top = note.frame.minY
        note.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).press(forDuration: 0.05, thenDragTo: note.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: -3)))
        sleep(1)
        XCTAssertLessThan(note.frame.minY, top - 20, "the wave held the page still")
        note.coordinate(withNormalizedOffset: CGVector(dx: 0.02, dy: 0.5)).tap()
        app.buttons.matching(NSPredicate(format: "identifier BEGINSWITH 'play '")).firstMatch.tap()
        XCTAssertTrue(app.buttons["Pause"].firstMatch.waitForExistence(timeout: 3))
        XCTAssertTrue(app.buttons["Pause"].firstMatch.waitForNonExistence(timeout: 10))
    }

    func testRecordStartsOnTheFirstTap() {
        var lost = 0
        for round in 0..<5 {
            open(joined: true)
            snapDish()
            press("Next")
            openRecorder()
            press("Record")
            if round == 0 { allowIfAsked() }
            if !app.buttons["Stop recording"].firstMatch.waitForExistence(timeout: 3) { lost += 1; print("LOST round \(round)"); shoot("lost \(round)") }
        }
        XCTAssertEqual(lost, 0)
    }
}
