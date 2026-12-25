import XCTest

final class Biting: Diner {
    private func eat(_ name: String, _ word: String, then done: String, with wishes: [String] = []) {
        open(joined: true, with: ["-fullday"] + wishes)
        quiet()
        for _ in 0..<8 where !(app.buttons[word].firstMatch.exists && app.buttons[word].firstMatch.isHittable) { app.swipeUp(velocity: .fast); usleep(500_000) }
        quiet()
        sleep(1)
        shoot("bite \(name) 1 waiting")
        hold(word, for: 2.2, shooting: "bite \(name) 2 holding")
        shoot("bite \(name) 3 eating")
        see(done)
        skipNudge()
        sleep(3)
        shoot("bite \(name) 4 done")
    }

    func testMyChefEats() { eat("food", "Chomp", then: "Chomped") }
    func testMyChefSips() { eat("drink", "Sip", then: "Sipped") }
    func testAFaceWithNoMouthFound() { eat("nomouth", "Chomp", then: "Chomped", with: ["-noMouth"]) }
}
