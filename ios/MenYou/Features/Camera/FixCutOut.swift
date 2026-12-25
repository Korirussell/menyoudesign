import SwiftUI

struct FixCutOut: View {
    @Environment(AppState.self) private var app
    let shot: Shot
    let done: (Shot?) -> Void
    private let found: CutMask

    @State private var mask: CutMask
    @State private var past: [CutMask] = []
    @State private var changed: Bool
    @State private var edit = 0
    @State private var fresh = 0
    @State private var tool: CuttingBoard.Tool
    @State private var brush = 22.0
    @State private var finishing = false
    private static let steps = 20

    init(shot: Shot, done: @escaping (Shot?) -> Void) {
        self.shot = shot
        self.done = done
        found = shot.found ?? shot.blank
        let mask = shot.mask ?? found
        _mask = State(initialValue: mask)
        _changed = State(initialValue: mask != found)
        _tool = State(initialValue: shot.things == nil ? .add : .pick)
    }

    var body: some View {
        VStack(spacing: 0) {
            TopBar(title: "Fix cut-out") { done(nil) }
            CuttingBoard(photo: shot.photo, mask: mask, edit: edit, fresh: fresh, tool: tool, brush: brush) { touch in
                guard !finishing else { return }
                switch touch {
                case .stroke(let line, let radius): paint(line, radius)
                case .tap(let spot): pick(spot)
                }
            }
            .clipShape(.rect(cornerRadius: 28)).padding(.horizontal, 16).padding(.top, 8)
            tools
        }
        .onCloth(app.feed.map { $0.cloth(of: $0.me) } ?? Cloth.plain)
    }

    private var tools: some View {
        VStack(spacing: 12) {
            HStack(spacing: 6) {
                ForEach(CuttingBoard.Tool.allCases.filter { $0 != .pick || shot.things != nil }, id: \.self) { one in Chip(label: one.rawValue, on: tool == one) { tool = one } }
            }
            if tool == .pick {
                Text("Tap anything in the photo to add it or take it off").font(.archivo(14)).frame(height: 34)
            } else {
                HStack(spacing: 12) {
                    Circle().fill(Color.ink).frame(width: 7, height: 7)
                    Slider(value: $brush, in: 8...48).tint(Color.ink).accessibilityLabel("Brush size")
                    Circle().fill(Color.ink).frame(width: 20, height: 20)
                }
                .frame(height: 34)
            }
            HStack(spacing: 8) {
                Button("Undo") { if let last = past.popLast() { show(last) } }.buttonStyle(.clear).disabled(past.isEmpty)
                Button("Start over") {
                    change(to: found)
                    fresh += 1
                }
                .buttonStyle(.clear).disabled(!changed)
                Button(finishing ? "Cutting…" : "Done") { finish() }.buttonStyle(.main)
            }
            .disabled(finishing)
            Text("Two fingers to zoom and move").font(.archivo(14)).foregroundStyle(Color.soft)
        }
        .padding(.horizontal, 16).padding(.vertical, 12)
    }

    private func change(to new: CutMask) {
        past = (past + [mask]).suffix(Self.steps)
        show(new)
    }

    private func show(_ new: CutMask) {
        mask = new
        changed = new != found
        edit += 1
    }

    private func onMask(_ spot: CGPoint) -> CGPoint { CGPoint(x: spot.x * Double(mask.width), y: spot.y * Double(mask.height)) }

    private func paint(_ line: [CGPoint], _ radius: Double) {
        Stopwatch.time("finger up") {
            var new = mask
            new.brush(along: line.map(onMask), radius: radius * Double(mask.width), adding: tool == .add)
            change(to: new)
        }
    }

    private func pick(_ spot: CGPoint) {
        Task {
            let at = onMask(spot), things = await shot.things?.value ?? []
            guard !finishing else { return }
            guard let thing = things.first(where: { $0.has(Int(at.x), Int(at.y)) }) else { return app.say("Nothing to pick up there. Try Erase or Bring back") }
            Stopwatch.time("tap a thing") {
                var new = mask
                new.toggle(thing)
                change(to: new)
            }
        }
    }

    private func finish() {
        guard !past.isEmpty else { return done(nil) }
        guard mask.kept > 0.002 else { return app.say("Nothing's left on the plate. Bring something back") }
        finishing = true
        Task { done(await shot.cut(to: mask)) }
    }
}
