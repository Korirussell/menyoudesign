import UIKit

@MainActor
@Observable
final class DiningRoom: NSObject {
    private static let near = 0.2, far = 0.33, outOfSight = 0.85, onScreen = 1.1, settled = 0.35, restMs = 110.0, longest = 0.1, lineupKept = 400, patience = 12
    private static let heardKey = "heard-lines"
    private(set) var talking: String?
    @ObservationIgnored private let stages = NSHashTable<PlateStage>.weakObjects()
    @ObservationIgnored private weak var chain: BeadChain?
    @ObservationIgnored let tilt = Tilt()
    @ObservationIgnored private var clock: CADisplayLink?
    @ObservationIgnored private var last = 0.0
    @ObservationIgnored private var restless = 0.0
    @ObservationIgnored private var spot: (stage: ObjectIdentifier, y: Double)?
    @ObservationIgnored private var heard = UserDefaults.pocket.stringArray(forKey: heardKey) ?? []

    func stage(_ dish: String) -> PlateStage? { stages.allObjects.first { $0.dish.id == dish } }

    func seat(_ stage: PlateStage) {
        stages.add(stage)
        wake()
    }

    func hang(_ chain: BeadChain) {
        self.chain = chain
        wake()
    }

    private func wake() {
        guard clock == nil else { return }
        last = 0
        clock = CADisplayLink(target: self, selector: #selector(tick))
        clock?.add(to: .main, forMode: .common)
    }

    func clear(_ stage: PlateStage) {
        stages.remove(stage)
        if talking == stage.dish.id { talking = nil }
        rest()
    }

    private func rest() {
        guard stages.allObjects.isEmpty, chain == nil else { return }
        tilt.sense(false)
        clock?.invalidate()
        clock = nil
    }

    var isServing: Bool { stages.allObjects.contains { $0.phase == .full || $0.phase == .feast || !$0.eating.isEmpty || $0.isCelebrating } }
    var isBusy: Bool { talking != nil || stages.allObjects.contains { $0.phase == .feast } || restless < Self.restMs * 3 }

    func waitForStillness() async {
        for _ in 0..<Self.patience where restless < Self.restMs && !Task.isCancelled { try? await Task.sleep(for: .milliseconds(50)) }
    }

    func quiet() { for stage in stages.allObjects where stage.isTalking { stage.stop() } }

    func talk(_ dish: String, _ on: Bool) {
        if on { talking = dish } else if talking == dish { talking = nil }
    }

    func hasHeard(_ line: String) -> Bool { heard.contains(line) }

    func hear(_ line: String) {
        guard !heard.contains(line) else { return }
        heard = (heard + [line]).suffix(Self.lineupKept)
        UserDefaults.pocket.set(heard, forKey: Self.heardKey)
    }

    func forget() {
        heard = []
        UserDefaults.pocket.removeObject(forKey: Self.heardKey)
    }

    @objc private func tick(_ link: CADisplayLink) {
        let now = link.timestamp, dt = last == 0 ? 1.0 / 60 : min(Self.longest, now - last)
        last = now
        let shown = stages.allObjects.compactMap { stage in stage.offCentre.map { (stage: stage, off: $0) } }.filter { abs($0.off) < Self.onScreen }
        for stage in stages.allObjects where abs(stage.offCentre ?? 1) > Self.outOfSight { stage.clearAway() }
        settle(shown.min { abs($0.off) < abs($1.off) }, dt)
        tilt.sense(chain?.app?.watchingTheFeed == true)
        tilt.tick(dt)
        CATransaction.begin()
        CATransaction.setDisableActions(true)
        chain?.tick(dt, push: tilt.push)
        for (stage, off) in shown {
            if abs(off) > Self.far { stage.leave() } else if abs(off) < Self.near, restless > Self.restMs, stage.app.watchingTheFeed || stage.isReplay { stage.arrive() }
            stage.tick(dt, now)
        }
        CATransaction.commit()
        rest()
    }

    private func settle(_ front: (stage: PlateStage, off: Double)?, _ dt: Double) {
        guard let front else { return spot = nil }
        let id = ObjectIdentifier(front.stage), y = front.off * front.stage.screenHeight
        let pace = spot?.stage == id ? abs(y - (spot?.y ?? y)) / (dt * 1000) : .infinity
        restless = pace > Self.settled ? 0 : restless + dt * 1000
        spot = (id, y)
    }
}

extension AppState {
    var watchingTheFeed: Bool { screen == .home && tab == .feed && sheet == nil && !cameraOpen && !wholeTable && recording == nil && leftAt == nil && !lookingClose && !watchingTheWeek }
}
