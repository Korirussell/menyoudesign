import SwiftUI

struct FixCutOut: View {
    @Environment(AppState.self) private var app
    let shot: Shot
    let done: (Shot?) -> Void
    private enum Tool: String, CaseIterable { case pick = "Tap a thing", erase = "Erase", add = "Bring back" }

    @State private var mask: CutMask
    @State private var stencil: CGImage?
    @State private var past: [CutMask] = []
    @State private var tool: Tool
    @State private var brush = 22.0
    @State private var view = Zoom()
    @State private var spot: CGPoint?
    private static let aboveFinger = 54.0, steps = 20

    init(shot: Shot, done: @escaping (Shot?) -> Void) {
        self.shot = shot
        self.done = done
        let mask = shot.mask ?? shot.blank
        _mask = State(initialValue: mask)
        _stencil = State(initialValue: mask.stencil)
        _tool = State(initialValue: shot.things.isEmpty ? .add : .pick)
    }

    var body: some View {
        VStack(spacing: 0) {
            TopBar(title: "Fix cut-out") { done(nil) }
            GeometryReader { space in picture(in: space.size) }.clipped()
            tools
        }
        .background(Color.paper.ignoresSafeArea())
    }

    private func picture(in space: CGSize) -> some View {
        let fit = min(space.width / Double(mask.width), space.height / Double(mask.height))
        let size = CGSize(width: Double(mask.width) * fit, height: Double(mask.height) * fit), corner = CGPoint(x: (space.width - size.width) / 2, y: (space.height - size.height) / 2)
        return ZStack(alignment: .topLeading) {
            Color.paper
            ZStack {
                Color.pen
                Image(uiImage: shot.photo).resizable().opacity(0.4)
                if let stencil { Image(uiImage: shot.photo).resizable().mask { Image(decorative: stencil, scale: 1).resizable() } }
            }
            .frame(width: size.width, height: size.height)
            .offset(x: corner.x, y: corner.y)
            .scaleEffect(view.scale, anchor: .topLeading)
            .offset(view.slide)
            if let spot {
                Circle().fill(.white.opacity(0.25)).strokeBorder(Color.pen, lineWidth: 1.6).background { Circle().stroke(.white, lineWidth: 2) }
                    .frame(width: brush * 2, height: brush * 2).position(spot)
            }
            FingerPad(value: "\(Int((mask.kept * 100).rounded()))% kept") { touch in feel(touch, fit: fit, corner: corner, space: space) }
        }
    }

    private var tools: some View {
        VStack(spacing: 12) {
            HStack(spacing: 6) {
                ForEach(Tool.allCases.filter { $0 != .pick || !shot.things.isEmpty }, id: \.self) { one in Chip(label: one.rawValue, on: tool == one) { tool = one } }
            }
            if tool == .pick {
                Text("Tap anything in the photo to add it or take it off").font(.inter(12.5)).foregroundStyle(Color.quiet).frame(height: 34)
            } else {
                HStack(spacing: 12) {
                    Circle().fill(Color.ink).frame(width: 7, height: 7)
                    Slider(value: $brush, in: 8...48).tint(Color.ink).accessibilityLabel("Brush size")
                    Circle().fill(Color.ink).frame(width: 20, height: 20)
                }
                .frame(height: 34)
            }
            HStack(spacing: 8) {
                Button("Undo") { if let last = past.popLast() { change(to: last) } }.buttonStyle(.quiet).disabled(past.isEmpty)
                Button("Start over") {
                    remember()
                    change(to: shot.found ?? shot.blank)
                    view = Zoom()
                }
                .buttonStyle(.quiet).disabled(mask == shot.found ?? shot.blank)
                Button("Done") { finish() }.buttonStyle(.ink)
            }
            Text("Two fingers to zoom and move").font(.inter(11.5)).foregroundStyle(Color.faint)
        }
        .padding(.horizontal, 16).padding(.vertical, 12)
        .overlay(alignment: .top) { Color.line.frame(height: 1) }
    }

    private func change(to new: CutMask) {
        mask = new
        stencil = new.stencil
    }

    private func remember() { past = (past + [mask]).suffix(Self.steps) }

    private func finish() {
        guard mask.kept > 0.002 else { return app.say("Nothing's left on the plate. Bring something back") }
        done(shot.cut(to: mask.withoutScraps()))
    }

    private func feel(_ touch: FingerPad.Touch, fit: Double, corner: CGPoint, space: CGSize) {
        func onPhoto(_ p: CGPoint) -> CGPoint { CGPoint(x: ((p.x - view.slide.width) / view.scale - corner.x) / fit, y: ((p.y - view.slide.height) / view.scale - corner.y) / fit) }
        switch touch {
        case .down(let finger):
            guard tool != .pick else { return }
            remember()
            let tip = CGPoint(x: finger.x, y: finger.y - Self.aboveFinger)
            spot = tip
            paint(from: onPhoto(tip), to: onPhoto(tip), fit: fit)
        case .move(let finger):
            guard let last = spot else { return }
            let tip = CGPoint(x: finger.x, y: finger.y - Self.aboveFinger)
            spot = tip
            paint(from: onPhoto(last), to: onPhoto(tip), fit: fit)
        case .up(let finger):
            spot = nil
            if tool == .pick { pick(onPhoto(finger)) }
        case .cancel:
            guard spot != nil else { return }
            spot = nil
            if let last = past.popLast() { change(to: last) }
        case .pinch(let grow, let from, let to): view.pinch(by: grow, from: from, to: to, in: space)
        }
    }

    private func paint(from a: CGPoint, to b: CGPoint, fit: Double) {
        mask.brush(from: a, to: b, radius: brush / fit / view.scale, adding: tool == .add)
        stencil = mask.stencil
    }

    private func pick(_ at: CGPoint) {
        guard let thing = shot.things.first(where: { $0.has(Int(at.x), Int(at.y)) }) else { return app.say("Nothing to pick up there. Try Erase or Bring back") }
        remember()
        var new = mask
        new.toggle(thing)
        change(to: new)
    }
}

private struct Zoom {
    var scale = 1.0, slide = CGSize.zero

    mutating func pinch(by grow: Double, from: CGPoint, to: CGPoint, in space: CGSize) {
        let new = min(6, max(1, scale * grow)), real = new / scale
        slide.width = min(0, max(space.width * (1 - new), to.x - (from.x - slide.width) * real))
        slide.height = min(0, max(space.height * (1 - new), to.y - (from.y - slide.height) * real))
        scale = new
    }
}

private struct FingerPad: UIViewRepresentable {
    enum Touch { case down(CGPoint), move(CGPoint), up(CGPoint), cancel, pinch(Double, from: CGPoint, to: CGPoint) }
    let value: String
    let feel: (Touch) -> Void

    func makeUIView(context: Context) -> Pad {
        let pad = Pad()
        pad.isMultipleTouchEnabled = true
        pad.isAccessibilityElement = true
        pad.accessibilityLabel = "Your photo"
        pad.accessibilityTraits = [.image, .allowsDirectInteraction]
        return pad
    }

    func updateUIView(_ pad: Pad, context: Context) {
        pad.feel = feel
        pad.accessibilityValue = value
    }

    final class Pad: UIView {
        var feel: (Touch) -> Void = { _ in }
        private var fingers: [UITouch] = []
        private var pinched = false
        private var last = (CGPoint.zero, 1.0)

        private var grip: (CGPoint, Double) {
            let a = fingers[0].location(in: self), b = fingers[1].location(in: self)
            return (CGPoint(x: (a.x + b.x) / 2, y: (a.y + b.y) / 2), max(1, hypot(a.x - b.x, a.y - b.y)))
        }

        override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent?) {
            let alone = fingers.isEmpty
            fingers += touches
            if fingers.count == 1 { feel(.down(fingers[0].location(in: self))) } else if fingers.count == 2 {
                if !alone { feel(.cancel) }
                pinched = true
                last = grip
            }
        }

        override func touchesMoved(_ touches: Set<UITouch>, with event: UIEvent?) {
            if fingers.count >= 2 {
                let now = grip
                feel(.pinch(now.1 / last.1, from: last.0, to: now.0))
                last = now
            } else if !pinched, let finger = fingers.first { feel(.move(finger.location(in: self))) }
        }

        override func touchesEnded(_ touches: Set<UITouch>, with event: UIEvent?) { lift(touches, kept: true) }
        override func touchesCancelled(_ touches: Set<UITouch>, with event: UIEvent?) { lift(touches, kept: false) }

        private func lift(_ touches: Set<UITouch>, kept: Bool) {
            if !pinched, let finger = fingers.first { feel(kept ? .up(finger.location(in: self)) : .cancel) }
            fingers.removeAll(where: touches.contains)
            if fingers.count >= 2 { last = grip }
            if fingers.isEmpty { pinched = false }
        }
    }
}
