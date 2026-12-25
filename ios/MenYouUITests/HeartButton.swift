import XCTest

final class HeartButton: Diner {
    private func eat(_ name: String, _ word: String, then done: String, holding: Double) {
        open(joined: true, with: ["-fullday"])
        quiet()
        for _ in 0..<8 where !(app.buttons[word].firstMatch.exists && app.buttons[word].firstMatch.isHittable) { app.swipeUp(velocity: .fast); usleep(500_000) }
        quiet()
        sleep(1)
        shoot("heart \(name) 1 waiting")
        holding > 0 ? hold(word, for: holding, shooting: "heart \(name) 2 holding") : press(word)
        shoot("heart \(name) 3 eating")
        see(done)
        skipNudge()
        sleep(3)
        shoot("heart \(name) 4 done")
    }

    func testChomp() { eat("chomp", "Chomp", then: "Chomped", holding: 0) }
    func testDevour() { eat("devour", "Chomp", then: "Chomped", holding: 2.2) }
    func testSip() { eat("sip", "Sip", then: "Sipped", holding: 0) }
    func testChug() { eat("chug", "Sip", then: "Sipped", holding: 2.2) }
}
