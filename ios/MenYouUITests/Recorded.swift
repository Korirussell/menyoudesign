import XCTest

final class Recorded: Diner {
    private static let answers = ProcessInfo.processInfo.environment["ANSWERS"] ?? URL(filePath: #filePath).deletingLastPathComponent().appending(path: "../../friend-test/answers").standardizedFileURL.path()
    private static let asked = ProcessInfo.processInfo.environment["ASKED"]

    override func setUpWithError() throws {
        try XCTSkipUnless(FileManager.default.fileExists(atPath: Self.answers), "no recorded answers here")
    }

    private func play(_ story: String, joined: Bool = true, refusing: String? = nil, with wishes: [String] = [], expecting sight: String = "MenYou") {
        open(joined: joined, with: ["-answers", Self.answers + "/" + story] + (refusing.map { ["-refusing", Self.answers + "/11-refusals/" + $0 + ".json"] } ?? []) + (Self.asked.map { ["-asked", $0] } ?? []) + wishes, expecting: sight)
    }

    private func findFriends() { press(app.buttons["Find friends"].firstMatch.exists ? "Find friends" : app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Friends' OR label BEGINSWITH 'Add friends'")).firstMatch.label) }

    private func snap(_ name: String) {
        sleep(1)
        shoot("re " + name)
    }

    private func signUp(as username: String, then sight: String) {
        press("Make my chef")
        press("I'm 18 or older")
        press("I agree to the test's rules")
        press("Next: your name")
        type("Ava", into: "Your name")
        type(username, into: "Username")
        app.keyboards.buttons["return"].firstMatch.tap()
        press("Next: your face")
        if !app.buttons["Snap 1 of 2: mouth closed"].firstMatch.waitForExistence(timeout: 4) { return see(sight) }
        press("Snap 1 of 2: mouth closed")
        press("Snap 2 of 2: mouth open")
        see("hello, chef")
        press("That's my chef")
        see(sight)
    }

    func test01NewPerson() {
        play("01-new-person", joined: false)
        signUp(as: "made_ava_new", then: "Teach your chef to talk")
        snap("01 teach")
        skipTeaching()
        see("Nobody's eating yet")
        press("You")
        see("Nothing to count yet")
        snap("01 you")
        press("Friends and groups")
        see("Add a friend and their food shows up")
        snap("01 friends")
    }

    func test02FromBeforeFriends() {
        play("02-from-before-friends", expecting: "Pick a username")
        type("made_ann", into: "Username")
        press("That's me")
        see("Old toast")
        findFriends()
        see("2 friends")
        snap("02 friends")
    }

    func test03FullFriendsPage() {
        play("03-full-friends-page")
        findFriends()
        see("Wants to be friends")
        see("Waiting for a yes")
        snap("03 friends")
        type("made", into: "Search for a friend")
        see("Stranger")
        snap("03 found")
        press("Clear search")
        type("nobodyhere", into: "Search for a friend")
        see("Nobody by that name")
        press("Clear search")
        app.swipeUp()
        see("Blocked")
        snap("03 blocked")
    }

    func test04FriendsAndBlocks() {
        play("04-friends-and-blocks")
        findFriends()
        press("Say yes to Asker")
        see("You and Asker are friends")
        press("Take back asking Ben")
        see("Took it back")
        gone("Take back asking Ben")
        scroll(to: app.buttons["Remove or block Asker"].firstMatch)
        press("Remove or block Asker")
        press("Remove Asker")
        see("Asker isn't your friend anymore")
        scroll(to: app.switches.firstMatch)
        app.switches.firstMatch.switches.firstMatch.tap()
        see("You're out of search")
        app.switches.firstMatch.switches.firstMatch.tap()
        see("People can find you in search")
        snap("04 end")
    }

    private func code(_ page: String) throws -> String {
        let all = try XCTUnwrap(JSONSerialization.jsonObject(with: Data(contentsOf: URL(filePath: Self.answers + "/05-codes/" + page + ".json"))) as? [String: Any])
        let code = try XCTUnwrap([all["answer"], all["body"]].compactMap { ($0 as? [String: Any])?["code"] as? String }.first)
        return code.prefix(4) + "-" + code.suffix(4)
    }

    func test05Codes() throws {
        play("05-codes")
        findFriends()
        press("My code")
        XCTAssertTrue(app.images["Your QR code"].firstMatch.waitForExistence(timeout: 20))
        see(try code("02-link"))
        snap("05 my code")
        press("Make the one I sent stop working")
        see(try code("03-link"))
        press("Scan a friend's code")
        see("You're friends now")
        see("Ben")
        play("05-codes", with: ["-nocamera"])
        findFriends()
        press("Scan a code")
        type(try code("05-whoseCode").lowercased(), into: "Friend's code")
        snap("05 typed")
        press("Add")
        see("Asked. You'll be friends when Cal says yes.")
        snap("05 asked")
    }

    func test06Groups() {
        play("06-groups")
        findFriends()
        scroll(to: app.buttons["New group"].firstMatch)
        press("New group")
        type("Made Soup Club", into: "Group name")
        app.keyboards.buttons["Done"].firstMatch.tap()
        for friend in ["Ben", "Cal", "Dee"] { press(friend) }
        press("Invite 3 friends")
        see("Waiting for")
        snap("06 group")
        sleep(5)
        snap("06 one yes")
        let invite = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Invite '")).firstMatch
        scroll(to: invite)
        invite.tap()
        see("got an invite")
        press("Back")
        see("Made Toast Club")
        snap("06 invites")
        scroll(to: app.buttons["Join Made Toast Club"].firstMatch)
        press("Join Made Toast Club")
        see("You're in Made Toast Club")
        let no = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Say no to '")).firstMatch
        scroll(to: no)
        no.tap()
        see("Said no to")
        let soup = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Made Soup Club'")).firstMatch
        scroll(to: soup)
        soup.tap()
        scroll(to: app.buttons["Leave group"].firstMatch)
        press("Leave group")
        press("Leave")
        see("You left Made Soup Club")
        gone("Made Soup Club,")
        snap("06 end")
    }

    func test07TwoRaces() {
        play("07-two-races")
        see("1 of Faraway's friends ate")
        snap("07 stranger")
        app.swipeUp(velocity: .fast)
        see("Made Maple Street: 2 of 3 ate")
        snap("07 race")
        press("Chomp")
        see("Made Maple Street's fastest this week")
        shoot("re 07 won")
        sleep(6)
        see("Made Climbing Crew: 2 of 3 ate")
        snap("07 over")
        app.swipeDown(velocity: .fast)
        hold("Chomp", for: 1.2)
        see("you and 1 of Faraway's friends ate")
        snap("07 devoured")
    }

    func test08LongFeed() {
        play("08-long-feed")
        press("See the whole table")
        for _ in 0..<14 where !app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS 'Made dish 35'")).firstMatch.exists { app.swipeUp(velocity: .fast) }
        see("Made dish 35")
        sleep(35)
        see("Made dish 35")
        snap("08 last")
    }

    func test09SundayAndStats() {
        play("09-sunday-and-stats", with: ["-sunday"], expecting: "of the week")
        snap("09 sunday")
        press("Skip")
        see("most devoured")
        sleep(2)
        snap("09 awards")
        press("Next: Made Empty Group")
        sleep(2)
        snap("09 other group")
        press("Done")
        press("You")
        see("Your fastest plate")
        snap("09 stats")
    }

    func test10TalkingAndTables() {
        play("10-talking-and-tables")
        see("Garlic ramen")
        snap("10 table")
        press("Post a dish")
        press("Take photo")
        see("Porcelain · swipe to change")
        postIt()
        see("On the menu")
        sleep(3)
        snap("10 posted")
        press("Hear everyone")
        snap("10 heard")
    }

    func test12TheRest() {
        play("12-the-rest")
        for name in ["one", "two", "three"] {
            snap("12 " + name)
            app.swipeUp(velocity: .fast)
        }
        press("You")
        scroll(to: app.buttons["Leave and delete everything"].firstMatch)
        press("Leave and delete everything")
        press("Delete everything")
        see("Eat what your friends cook")
    }

    func test12Sounds() {
        play("12-the-rest")
        press("You")
        skipNudge()
        teachAll(from: "Record your own sounds")
        see("Your chef talks like you now")
        see("Your own sounds")
        snap("12 taught")
        scroll(to: app.buttons["Record ba, ki and mo again"].firstMatch)
        press("Record ba, ki and mo again")
        sleep(2)
        teach("ki")
        press("Keep these sounds")
        see("Your chef talks like you now")
        scroll(to: app.buttons["Delete your sounds"].firstMatch)
        press("Delete your sounds")
        press("Delete my sounds")
        see("The house voice, tuned just for you")
        snap("12 forgotten")
    }

    private func refused(_ name: String, _ words: String) {
        see(words)
        shoot("re no " + name)
    }

    func testRefusedNames() {
        play("01-new-person", joined: false, refusing: "01-nameFree")
        signUp(as: "made_ben_35", then: "Somebody has that username. Try another")
        shoot("re no 01")
        for (name, words) in [("02-signUp", "Somebody has that username. Try another"), ("06-signUp", "Tick both boxes first"), ("07-signUp", "Lots of people are joining right now")] {
            play("01-new-person", joined: false, refusing: name)
            signUp(as: "made_ava_new", then: words)
            shoot("re no " + name.prefix(2))
        }
    }

    func testRefusedUsernames() {
        for (name, words) in [("03-username", "Somebody has that username. Try another"), ("04-username", "Usernames are 3 to 20 letters"), ("05-username", "keep it kind")] {
            play("02-from-before-friends", refusing: name, expecting: "Pick a username")
            type("made_ann", into: "Username")
            press("That's me")
            refused(String(name.prefix(2)), words)
        }
    }

    func testRefusedFriends() {
        play("03-full-friends-page", refusing: "08-befriend")
        findFriends()
        type("made", into: "Search for a friend")
        press("Add Stranger")
        refused("08", "Couldn't find that person")
        play("03-full-friends-page", refusing: "19-find")
        findFriends()
        type("made", into: "Search for a friend")
        refused("19", "That's a lot at once. Try again later")
        play("03-full-friends-page", refusing: "16-answerInvite")
        findFriends()
        press("Join Made Soup Club")
        refused("16", "That group's gone")
    }

    func testRefusedCodes() {
        for (name, words) in [("10-useCode", "That code doesn't work anymore"), ("11-useCode", "That's your own code")] {
            play("05-codes", refusing: name, with: ["-nocamera"])
            findFriends()
            see("Let people find me")
            press("Scan a code")
            type("abcdefgh", into: "Friend's code")
            press("Add")
            refused(String(name.prefix(2)), words)
        }
    }

    func testRefusedGroups() {
        for (name, words) in [("09-makeGroup", "You have to be friends first"), ("12-makeGroup", "Pick at least one friend"), ("14-makeGroup", "20 groups is the most")] {
            play("06-groups", refusing: name)
            findFriends()
            scroll(to: app.buttons["New group"].firstMatch)
            press("New group")
            type("Made Nope", into: "Group name")
            app.keyboards.buttons["Done"].firstMatch.tap()
            press("Ben")
            press("Invite Ben")
            refused(String(name.prefix(2)), words)
        }
    }

    func testRefusedInvites() {
        for (name, words) in [("13-invite", "That group is full"), ("15-invite", "That group's gone"), ("17-leaveGroup", "You left")] {
            play("07-two-races", refusing: name)
            findFriends()
            let group = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Made '")).firstMatch
            scroll(to: group)
            group.tap()
            if name.hasSuffix("invite") {
                let invite = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Invite '")).firstMatch
                scroll(to: invite)
                invite.tap()
            } else {
                scroll(to: app.buttons["Leave group"].firstMatch)
                press("Leave group")
                press("Leave")
            }
            refused(String(name.prefix(2)), words)
        }
    }

    func testRefusedFood() {
        play("09-sunday-and-stats", refusing: "18-week", with: ["-sunday"])
        sleep(4)
        refused("18", "Fast soup")
        play("10-talking-and-tables", refusing: "22-sounds")
        press("You")
        skipNudge()
        teachAll(from: "Record your own sounds")
        refused("22", "Record ba, ki and mo first")
        play("07-two-races", refusing: "21-bite")
        press("Chomp")
        refused("21", "That dish is gone")
        play("08-long-feed", refusing: "28-feed")
        press("See the whole table")
        for _ in 0..<8 { app.swipeUp(velocity: .fast) }
        see("Made dish 30")
        shoot("re no 22")
        play("07-two-races", refusing: "20-feed", expecting: "Eat what your friends cook")
        shoot("re no 20")
    }
}
