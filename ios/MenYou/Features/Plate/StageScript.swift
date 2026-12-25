import SwiftUI

extension PlateStage {
    private static let hostDoor = Head.Pose(x: 36, y: -28, r: 0, s: 0.6), hostSeat = Head.Pose(x: 195, y: 318, r: 0, s: 1.55)
    private static let apart = 380.0, flung = 330.0, talkingSize = 1.7, spielSize = 2.75, inView = 0.8

    private static let thump = UIImpactFeedbackGenerator(style: .heavy)

    var still: Bool { UIAccessibility.isReduceMotionEnabled }
    var mine: Bool { dish.who == me }
    var hostLine: String { "\(dish.id) story" }
    private func line(of review: Review) -> String { "\(dish.id) \(review.who) \(review.recording ?? review.words ?? "")" }

    func pause(_ ms: Double) async throws { try await Task.sleep(for: .milliseconds(ms)) }

    private func begin(_ work: @escaping () async throws -> Void) {
        script?.cancel()
        script = Task { try? await work() }
    }

    func isStillEating(_ who: String) -> Bool { !shined && dish.bites.contains(who) && (phase == .munch) }

    func isAtTheFood(_ who: String) -> Bool { isStillEating(who) && isTheirTurn(who) }

    func arrive() {
        guard phase == .munch, food.isServed else { return }
        phase = .cough
        Self.thump.prepare()
        begin { try await self.coughUp() }
    }

    private func coughUp() async throws {
        try await pause(160)
        let eaters = dish.bites.filter { heads[$0] != nil }
        if dish.isDrink, !eaters.isEmpty {
            for who in eaters where isTheirTurn(who) { heads[who]?.suck(true) }
            app.speaker.effect { Effects.slurp(pulls: 3) }
            try await pause(560)
        }
        try await withThrowingTaskGroup(of: Void.self) { group in
            for (i, who) in eaters.enumerated() {
                group.addTask { @MainActor in
                    try await self.pause(Double(i) * 130)
                    try await self.spit(who)
                }
            }
            try await group.waitForAll()
        }
        if !eaters.isEmpty {
            food.kick(1.5)
            app.speaker.effect(Effects.pop)
        }
        phase = .look
        showUnheard()
        guard let story = dish.story, !mine, !app.room.hasHeard(hostLine), !UIAccessibility.isVoiceOverRunning else {
            try await pause(500)
            return try await backToIt()
        }
        try await pause(eaters.isEmpty ? 120 : 260)
        try await spiel(story, onItsOwn: true)
        try await backToIt()
    }

    private func backToIt() async throws {
        let eaters = isShared ? dish.bites.filter { heads[$0] != nil && food.bites[$0]?.goal == 0 } : []
        defer { shine() }
        if isShared { for who in dish.bites where heads[who] == nil { food.eat(who, true) } }
        guard !eaters.isEmpty else { return }
        eating.formUnion(eaters)
        defer { eating.subtract(eaters); for who in eaters { settle(who) } }
        for who in eaters {
            guard let head = heads[who] else { continue }
            head.stack(5)
            head.mouth(dish.isDrink ? 0 : 1)
            head.go(to: atBite(who))
            if dish.isDrink { dip(who) }
            try await pause(110)
        }
        try await pause(140)
        for who in eaters {
            heads[who]?.mouth(0)
            if dish.isDrink { heads[who]?.suck(true) }
            food.eat(who, true)
            food.kick(0.8)
            if !still, !dish.isDrink { crumbs.burst(from: spot(who).at, 6, power: 0.8) }
            app.speaker.effect { [drink = dish.isDrink] in drink ? Effects.slurp(pulls: 1) : Gibberish.crunch() }
            try await pause(90)
        }
        try await pause(420)
    }

    private func spit(_ who: String) async throws {
        guard let head = heads[who] else { return }
        let (spot, side) = spot(who)
        guard !dish.isDrink else { return try await letGo(head) }
        head.mouth(0)
        head.shake = 5
        head.go { $0.s = Self.munching * 1.22; $0.r = 0 }
        try await pause(270)
        head.shake = 0
        head.mouth(1)
        head.go(to: Head.Pose(x: head.home.x * 0.55 + spot.x * 0.45, y: head.home.y * 0.55 + spot.y * 0.45, r: side * -14, s: Self.munching))
        app.speaker.effect { Effects.cough(as: who) }
        if !still { crumbs.spray(from: CGPoint(x: head.now.x, y: head.now.y + 18), to: spot, 15) }
        try await pause(200)
        food.eat(who, false)
        food.kick(0.7)
        try await pause(130)
        head.mouth(0)
        head.stack(Head.homeLayer)
        head.go(to: head.home)
        cloth.clear(who)
    }

    private func letGo(_ head: Head) async throws {
        let who = head.who
        if isTheirTurn(who) {
            head.mouth(0.5)
            app.speaker.effect(Effects.spit)
            if !still { crumbs.burst(from: head.lips, 5, power: 0.5) }
            straws.lift(who)
            try await pause(110)
        }
        food.eat(who, false)
        head.mouth(0)
        head.stack(Head.homeLayer)
        head.go(to: head.home)
        cloth.clear(who)
    }

    private func spiel(_ story: Story, onItsOwn: Bool = false) async throws {
        app.room.hear(hostLine)
        setTalking(true)
        let head = bringHost()
        head.go(to: Head.Pose(x: Self.middle.x, y: Self.middle.y - 14, r: -3, s: Self.spielSize))
        app.speaker.effect(Effects.pop)
        try await pause(330)
        try await say(Spoken(who: dish.who, story: story), from: head, at: CGPoint(x: Self.middle.x, y: 325), onItsOwn: onItsOwn)
        try await pause(420)
        sendHost()
        setTalking(false)
    }

    private func bringHost() -> Head {
        let host = heads[dish.who] ?? {
            let head = Head(who: dish.who, at: Self.hostDoor)
            head.wear(app.face(dish.who))
            heads[dish.who] = head
            people.addSublayer(head.layer)
            return head
        }()
        hostAway?.cancel()
        host.stack(12)
        host.layer.isHidden = false
        app.hostOut = dish.id
        return host
    }

    private func sendHost() {
        guard let head = heads[dish.who], !head.layer.isHidden else { return }
        head.mouth(0)
        head.go(to: Self.hostDoor)
        hostAway?.cancel()
        hostAway = Task {
            try? await Task.sleep(for: .milliseconds(still ? 0 : 340))
            guard !Task.isCancelled else { return }
            head.layer.isHidden = true
            if app.hostOut == dish.id { app.hostOut = nil }
        }
    }

    private func say(_ line: any Line, from head: Head, at spot: CGPoint, onItsOwn: Bool = false) async throws {
        let speech: Speech
        do { speech = try await app.speech(for: line) } catch {
            try Task.checkCancellation()
            if !onItsOwn { app.say("Couldn't play that one. Try again") }
            return
        }
        try Task.checkCancellation()
        bubble.fill(speech.words, who: app.name(of: line.who))
        let others = heads.values.filter { $0 !== head && !$0.layer.isHidden && $0.who != dish.who }.map(\.goal)
        let place = BubblePlace(seating: room.seating(for: dish), nameTop: room.nameTop(of: dish, scale: scale), faces: others, speaker: head.goal).best(of: BubblePlace.widths.map(bubble.size), near: spot)
        bubble.take(place.size)
        bubble.center = CGPoint(x: bounds.midX + (place.centre.x - Self.middle.x) * scale, y: bounds.midY + (place.centre.y - Self.middle.y) * scale)
        app.playing = Playing(dish: dish.id, who: line.who, words: line.words ?? "")
        bubble.appear(scale: scale)
        saying = (speech, head, await app.speaker.begin(speech.sound, evenOnSilent: !onItsOwn))
        defer { hushBubble() }
        try await pause(speech.ms)
        if line.who != me { app.heardSomeone() }
    }

    private func hushBubble() {
        saying?.head.mouth(0)
        saying?.head.react(nil)
        saying = nil
        bubble.vanish()
    }

    private func exchange(_ review: Review, only newest: (any Line)? = nil) async throws {
        for line in newest.map({ [$0] }) ?? review.thread {
            guard let head = line.who == dish.who ? bringHost() : heads[line.who] else { continue }
            let host = line.who == dish.who, home = head.home
            let at = host ? Self.hostSeat : Head.Pose(x: home.x + (Self.middle.x - home.x) * 0.24, y: home.y + (Self.middle.y - home.y) * 0.24, r: home.r * 0.3, s: Self.talkingSize)
            head.stack(11)
            head.go(to: at)
            app.speaker.effect(Effects.pop)
            try await pause(200)
            try await say(line, from: head, at: CGPoint(x: at.x, y: at.y > Self.middle.y ? at.y - (host ? 112 : 118) : at.y + 86))
            try await pause(130)
            if host { sendHost() } else { settle(line.who) }
        }
        app.room.hear(line(of: review))
    }

    func hearEveryone() {
        if isTalking { return stop() }
        app.note("played", dish: dish.id, detail: "all")
        play(dish.reviews, storyFirst: mine || dish.reviews.isEmpty || !app.room.hasHeard(hostLine))
    }

    func hearStory() {
        if isTalking { return stop() }
        if dish.story != nil { play([], storyFirst: true) }
    }

    func say(mine line: any Line, in review: Review) {
        begin {
            self.setTalking(true)
            try await self.exchange(review, only: line)
            self.setTalking(false)
        }
    }

    func play(_ reviews: [Review], storyFirst: Bool = false) {
        app.hush()
        finish()
        begin {
            self.setTalking(true)
            if storyFirst, let story = self.dish.story {
                try await self.spiel(story)
                try await self.pause(160)
                self.setTalking(true)
            }
            for review in reviews {
                try await self.exchange(review)
                try await self.pause(140)
            }
            self.setTalking(false)
        }
    }

    func stop() {
        script?.cancel()
        app.speaker.stop()
        hushBubble()
        finish()
        setTalking(false)
    }

    private func finish() {
        phase = .look
        for who in dish.bites { food.eat(who, staysGone(who)) }
        for who in heads.keys { who == dish.who ? sendHost() : settle(who) }
    }

    private func setTalking(_ on: Bool) {
        isTalking = on
        app.room.talk(dish.id, on)
        if !on, app.playing?.dish == dish.id { app.playing = nil }
        showUnheard()
        if !on { shine() }
    }

    func showUnheard() {
        for (who, head) in heads {
            head.unheard = phase == .look && !isTalking && who != dish.who && who != me && dish.reviews.contains { $0.who == who && !app.room.hasHeard(line(of: $0)) }
        }
    }

    func settle(_ who: String) {
        guard let head = heads[who] else { return }
        head.mouth(0)
        head.shake = 0
        let eating = isAtTheFood(who)
        eating ? cloth.eat(who) : cloth.clear(who)
        if dish.isDrink { eating ? dip(who) : straws.lift(who) }
        head.stack(eating ? 5 : Head.homeLayer)
        head.go(to: eating ? atBite(who) : head.home)
    }

    func leave() {
        guard phase != .munch else { return }
        if isTalking {
            app.speaker.stop()
            hushBubble()
        }
        phase = .munch
        fresh = false
        foodIsBack = false
        bringFoodBack(staying: false)
        setTalking(false)
        sendHost()
        for who in heads.keys where who != dish.who && !dish.bites.contains(who) { settle(who) }
        begin {
            for who in self.dish.bites {
                self.settle(who)
                try await self.pause(70)
                Task {
                    try? await self.pause(120)
                    guard self.phase == .munch else { return }
                    self.food.eat(who, true)
                    if !self.still, !self.dish.isDrink { self.crumbs.burst(from: self.spot(who).at, 6, power: 0.6) }
                }
            }
        }
    }

    var isShared: Bool { app.feed.map { dish.sharers(in: $0).count >= Share.fewest } == true }

    private func staysGone(_ who: String) -> Bool { !foodIsBack && (isShared || fresh && who == me) }

    func crashIn(_ hungry: [String]) {
        eating.formUnion(hungry)
        for (i, who) in hungry.enumerated() {
            guard i > 0 else { takeBite(who); continue }
            Task {
                try? await pause(Double(i) * Self.apart)
                takeBite(who)
            }
        }
    }

    func takeBite(_ who: String) {
        guard let head = heads[who], dish.bites.contains(who) else {
            food.eat(who, true)
            eating.remove(who)
            return
        }
        let isMe = who == me, scale = dish.bite(by: who).scale, at = atBite(who), (spot, side) = spot(who), big = 0.75 + scale * 0.45
        head.wear(app.face(who))
        if isMe && (isTalking || phase == .cough) || saying?.head === head { stop() }
        eating.insert(who)
        if isMe {
            fresh = true
            head.jump(to: Head.Pose(x: Self.middle.x, y: Self.size.height + 90, r: 0, s: 0.5))
        }
        head.stack(12)
        if dish.isDrink {
            Task {
                await takeSip(by: who, still: still)
                sitBackDown(who)
            }
            return
        }
        if isDevouring(who) {
            Task {
                await devour(who, head)
                sitBackDown(who)
            }
            return
        }
        head.mouth(1)
        head.go(to: Head.Pose(x: at.x + side * 60, y: at.y - 22, r: side * 24, s: at.s * big))
        Task {
            try? await pause(250)
            head.go(to: Head.Pose(x: at.x, y: at.y, r: side * -10, s: at.s * big))
            try? await pause(130)
            head.mouth(0)
            food.eat(who, true)
            cloth.eat(who)
            app.speaker.effect { Gibberish.crunch() }
            if isMe { Self.thump.impactOccurred() }
            food.kick(1.9 * scale)
            if !still { crumbs.burst(from: spot, Int(16 * scale), power: 0.8 + scale * 0.35) }
            for _ in 0..<3 {
                try? await pause(105)
                head.mouth(0.6)
                try? await pause(95)
                head.mouth(0)
                cloth.bite(who)
                if !still { crumbs.drop(from: spot, 2) }
            }
            try? await pause(160)
            sitBackDown(who)
        }
    }

    private func sitBackDown(_ who: String) {
        eating.remove(who)
        settle(who)
        showUnheard()
        shine()
    }

    func canSwat(_ who: String) -> Bool { phase == .look && who != dish.who && who != me && !isAsleep(who) && !flying.contains(who) && !eating.contains(who) && saying?.head.who != who }

    func swat(_ who: String, toward way: Double? = nil) {
        guard canSwat(who), let head = heads[who] else { return }
        let side = way ?? (head.now.x < Self.middle.x ? -1 : 1)
        flying.insert(who)
        app.speaker.effect(Effects.swat)
        Self.thump.impactOccurred()
        food.kick(1.2)
        head.stack(14)
        head.go(to: Head.Pose(x: head.now.x + side * Self.flung, y: head.now.y - 90, r: side * 560, s: 1))
        if !still { crumbs.burst(from: CGPoint(x: head.now.x, y: head.now.y), 9) }
        Task {
            try? await pause(440)
            head.jump(to: Head.Pose(x: Self.middle.x - side * Self.flung, y: 330, r: 0, s: 1))
            app.speaker.effect(Effects.pop)
            if dish.bites.contains(who), !shined, phase == .look { await biteAgain(head) }
            flying.remove(who)
            settle(who)
        }
    }

    private func biteAgain(_ head: Head) async {
        let who = head.who
        head.mouth(dish.isDrink ? 0 : 1)
        head.go(to: atBite(who))
        if dish.isDrink { dip(who) }
        try? await pause(300)
        guard phase == .look else { return }
        head.mouth(0)
        if dish.isDrink { head.suck(true) }
        app.speaker.effect { [drink = dish.isDrink] in drink ? Effects.slurp(pulls: 1) : Gibberish.crunch() }
        food.kick(0.9)
        if !still, !dish.isDrink { crumbs.burst(from: spot(who).at, 8, power: 0.8) }
        try? await pause(260)
    }

    private func kept(_ head: Head, leaning lean: Double, swaying sway: Double) -> Double {
        let hat = sin((head.now.r + lean) * .pi / 180) * 37, room = room.halfWide(for: dish), x = head.now.x - Self.middle.x + sway
        let right = room - max(32, 25 + hat) * head.now.s, left = max(32, 25 - hat) * head.now.s - room
        return sway + max(left, min(right, x)) - x
    }

    func tick(_ dt: Double, _ now: Double) {
        food.tick(dt, still: still)
        cloth.tick(dt, still: still)
        takeTurns(now, still: still)
        let seen = abs(offCentre ?? 1) < Self.inView
        if let (speech, head, began) = saying, let began {
            let ms = (CACurrentMediaTime() - began) * 1000
            head.mouth(speech.loud(at: ms))
            bubble.show(speech.said(by: ms))
            if !still { head.react(speech.reactions.last { ms >= $0.at && ms < $0.at + Reaction.lasts }?.reaction) }
        }
        for (who, head) in heads where !head.layer.isHidden {
            let eats = phase != .cough && isAtTheFood(who) && !isTalking && !eating.contains(who)
            if eats, seen { cloth.chew(who, dt) }
            if eats, !still {
                let chew = sin(now * 14 + head.beat)
                if dish.isDrink {
                    head.suck(sin(now * 9 + head.beat) > -0.35)
                    if .random(in: 0..<1) < dt * 0.5 { crumbs.drop(from: head.lips) }
                } else {
                    head.mouth(chew > 0 ? 0.4 + chew * 0.4 : 0)
                    if .random(in: 0..<1) < dt * 2.2 { crumbs.drop(from: CGPoint(x: head.now.x, y: head.now.y + 20)) }
                }
            }
            let tilt = app.room.tilt, lean = still ? 0 : tilt.turn * 0.85 + (eats && !dish.isDrink ? sin(now * 14 + head.beat) * 3 : sin(now * 2.1 + head.beat) * 2.4)
            head.tick(dt, lean: lean, sway: who == dish.who || flying.contains(who) ? 0 : kept(head, leaning: lean, swaying: still ? 0 : tilt.push * 26), still: still)
        }
        straws.tick(dt, heads, still: still)
        crumbs.tick(dt, tilt: app.room.tilt.push, eating: dish.isDrink || !eating.isEmpty || dish.bites.contains(where: isStillEating))
    }
}

struct Spoken: Line {
    let who: String
    let kind: LineKind
    let words, recording: String?
    let levels: [Double]?

    init(who: String, story: Story) {
        self.who = who
        (kind, words, recording, levels) = (story.kind, story.words, story.recording, story.levels)
    }
}

extension AppState {
    func speech(for line: any Line) async throws -> Speech {
        guard line.kind == .voice, let path = line.recording else { return await .typed(line.words ?? "", as: line.who) }
        return try .taped(await pantry.file(path, from: kitchen), words: line.words, levels: line.levels ?? [])
    }
}
