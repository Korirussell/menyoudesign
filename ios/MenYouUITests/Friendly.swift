import XCTest

final class Friendly: Diner {
    private func visit(_ wishes: String..., expecting sight: String = "MenYou") { open(joined: true, with: ["-friends"] + (wishes.contains("-nofriends") ? [] : ["-fullday"]) + wishes, expecting: sight) }

    private func friendsScreen(_ wishes: String...) {
        open(joined: true, with: ["-friends", "-fullday"] + wishes, expecting: "MenYou")
        press("Friends, 3 waiting")
        see("Wants to be friends")
    }

    func testSignUpWithoutACode() {
        open(with: ["-friends", "-nofriends"])
        see("Eat what your friends cook")
        sleep(1)
        shoot("fr welcome")
        press("Make my chef")
        see("Before you cook")
        press("I'm 18 or older")
        press("I agree to the test's rules")
        shoot("fr agree")
        press("Next: your name")
        type("Ana", into: "Your name")
        type("Taken!", into: "Username")
        sleep(1)
        shoot("fr name")
        app.keyboards.buttons["return"].firstMatch.tap()
        see("Somebody has that username. Try another")
        shoot("fr taken")
        press("Next: your face")
        XCTAssertFalse(app.buttons["Snap 1 of 2: mouth closed"].waitForExistence(timeout: 3))
        type("_2", into: "Username")
        app.keyboards.buttons["return"].firstMatch.tap()
        press("Next: your face")
        press("Snap 1 of 2: mouth closed")
        press("Snap 2 of 2: mouth open")
        see("hello, chef")
        press("That's my chef")
        skipTeaching()
        see("Nobody's eating yet")
        sleep(1)
        shoot("fr empty")
        press("Find friends")
        see("Add a friend and their food shows up in your feed")
        sleep(1)
        shoot("fr none")
    }

    func testPeopleAlreadyInPickAUsername() {
        visit("-nousername", expecting: "Pick a username")
        shoot("fr username")
        type("taken", into: "Username")
        press("That's me")
        see("Somebody has that username. Try another")
        type("_3", into: "Username")
        press("That's me")
        see("Friends, 3 waiting")
        press("You")
        see("@taken_3")
        sleep(1)
        shoot("fr you")
        press("Username, @taken_3")
        see("Pick a username")
        press("Back")
        see("@taken_3")
    }

    func testRequestsAndSearch() {
        friendsScreen()
        sleep(1)
        shoot("fr friends")
        press("Say yes to Mika")
        see("You and Mika are friends")
        press("Say no to Jo")
        see("Said no")
        gone("Say no to Jo")
        app.swipeUp()
        sleep(1)
        shoot("fr friends lower")
        app.swipeDown(velocity: .fast)
        type("zo", into: "Search for a friend")
        see("Type at least 3 letters.")
        type("e", into: "Search for a friend")
        press("Add Zoe")
        see("Zoe has to say yes")
        sleep(1)
        shoot("fr search")
        press("Clear search")
        type("nobody", into: "Search for a friend")
        see("Nobody by that name")
    }

    func testRemoveAndBlock() {
        friendsScreen()
        press("Remove or block Mika")
        press("Block Mika")
        see("Mika is blocked")
        scroll(to: app.buttons["Remove or block Ben"].firstMatch)
        press("Remove or block Ben")
        sleep(1)
        shoot("fr menu")
        press("Remove Ben")
        see("Ben isn't your friend anymore")
        gone("Remove or block Ben")
        scroll(to: app.switches.firstMatch)
        shoot("fr blocked")
        press("Unblock Mika")
        see("Mika can find you again")
    }

    func testCodes() {
        friendsScreen()
        press("My code")
        XCTAssertTrue(app.images["Your QR code"].firstMatch.waitForExistence(timeout: 20))
        see("@ana")
        sleep(1)
        shoot("fr code")
        press("Scan a friend's code")
        sleep(1)
        shoot("fr scan")
        see("You're friends now")
        sleep(1)
        shoot("fr met")
        press("Done")
        see("Wants to be friends")
    }

    func testTypeACode() {
        friendsScreen("-nocamera")
        press("Scan a code")
        type("nope", into: "Friend's code")
        press("Add")
        see("Codes are 8 letters and numbers")
        type(String(repeating: XCUIKeyboardKey.delete.rawValue, count: 4) + "leel-ee22", into: "Friend's code")
        shoot("fr typed code")
        press("Add")
        see("when Lee says yes")
        sleep(1)
        shoot("fr typed code asked")
    }

    func testFriendNotifications() {
        for (hello, sight) in [("ask,jo", "Say yes to Jo"), ("invite,ben,soup", "Join Sunday Soup"), ("yes,ben", "Remove or block Ben")] {
            visit("-hello", hello)
            see("Let people find me")
            XCTAssertTrue(app.buttons[sight].firstMatch.waitForExistence(timeout: 20), "never reached \(sight)")
            sleep(2)
            XCTAssertTrue(app.buttons[sight].firstMatch.isHittable, "\(sight) is off the screen")
            shoot("fr hello " + hello.prefix(3))
        }
        visit("-hello", "invite,ben,maple")
        see("Fastest plate this week")
        shoot("fr hello group")
    }

    func testANewDishKeepsTheOlderPages() {
        visit("-pages")
        let before = everyDish()
        press("Back to one dish")
        press("Post a dish")
        press("Take photo")
        see("Porcelain · swipe to change")
        postIt()
        see("On the menu")
        skipNudge()
        sleep(32)
        let after = everyDish()
        XCTAssertGreaterThan(before.count, 8)
        XCTAssertEqual(before.subtracting(after), [])
    }

    private func everyDish() -> Set<String> {
        press("See the whole table")
        sleep(1)
        for _ in 0..<4 { app.swipeDown() }
        var seen: Set<String> = [], last = -1
        while seen.count != last {
            last = seen.count
            for _ in 0..<2 {
                sleep(1)
                seen.formUnion(app.buttons.allElementsBoundByIndex.map(\.label).filter { $0.contains(", by ") })
                app.swipeUp()
            }
        }
        return seen
    }

    func testMakeAGroup() {
        friendsScreen()
        scroll(to: app.buttons["New group"].firstMatch)
        press("New group")
        type("Soup Club", into: "Group name")
        app.keyboards.buttons["Done"].firstMatch.tap()
        for friend in ["Ben", "Cam", "Dee"] { press(friend) }
        sleep(1)
        shoot("fr new group")
        press("Invite 3 friends")
        see("Waiting for Ben, Cam, and Dee to say yes.")
        shoot("fr group waiting")
        press("Back")
        press("Soup Club, waiting for 3")
        see("When everybody here eats a plate")
        sleep(1)
        shoot("fr group")
        scroll(to: app.buttons["Invite Tre"].firstMatch)
        press("Invite Tre")
        see("Tre got an invite")
        scroll(to: app.buttons["Leave group"].firstMatch)
        press("Leave group")
        press("Leave")
        see("You left Soup Club")
        gone("Soup Club,")
    }

    func testJoinAGroup() {
        friendsScreen()
        scroll(to: app.buttons["Join Sunday Soup"].firstMatch)
        see("Saying yes also makes you friends with Ava and Max.")
        shoot("fr invite")
        press("Join Sunday Soup")
        see("You're in Sunday Soup")
        gone("Join Sunday Soup")
    }

    func testOneDishRacesInTwoGroups() {
        visit("-race", "-wait", "6", "-best", "3")
        see("Maple Street: 0 of 4 ate")
        shoot("fr race start")
        see("Maple Street ate it in")
        shoot("fr race one")
        see("3am Kitchen's fastest this week")
        shoot("fr race two")
        sleep(7)
        see("3am Kitchen: ")
        shoot("fr race over")
    }

    func testTheFeedTurnsPages() {
        visit("-pages")
        for _ in 0..<9 {
            app.swipeUp(velocity: .fast)
            sleep(1)
        }
        see("Carrot cake for breakfast")
        shoot("fr page two")
        press("See the whole table")
        sleep(2)
        shoot("fr whole table")
    }

    func testStrangersAreOnlyANumber() {
        visit("-dark")
        for _ in 0..<7 where !app.staticTexts["Taco salad"].firstMatch.isHittable {
            app.swipeUp(velocity: .fast)
            sleep(1)
        }
        see("2 of Sam's friends ate")
        shoot("fr strangers dark")
        press("Friends, 3 waiting")
        see("Wants to be friends")
        sleep(1)
        shoot("fr friends dark")
        press("My code")
        sleep(2)
        shoot("fr code dark")
    }

    func testEachGroupHasASunday() {
        visit("-sunday", expecting: "of the week")
        see("Maple Street")
        press("Skip")
        press("Next: 3am Kitchen")
        see("first bite")
        sleep(2)
        shoot("fr sunday two")
        press("Done")
        press("You")
        scroll(to: app.buttons["3am Kitchen's week, Watch"])
        shoot("fr weeks")
    }

    func testTodaysServerKeepsCodes() {
        open(joined: true)
        XCTAssertFalse(app.buttons["Friends"].exists)
        press("You")
        see("Invite your group")
        XCTAssertFalse(app.buttons["Friends and groups"].exists)
    }
}
