import SwiftUI

struct ScrubWave: View {
    @Environment(AppState.self) private var app
    let clip: String
    let levels: [Double]
    let length: Double
    var bars = 22, height = 44.0
    let ready: () async -> Bool
    let play: () -> Void
    @State private var resumes = false
    @State private var dragged: Double?
    private static let step = 0.25, shortest = 0.08

    private var place: Double { app.notes.place(in: clip) }
    private var on: Bool { app.notes.isOn(clip) }
    private var time: String { (place > 0 ? place : length).formatted(.number.precision(.fractionLength(1))) }

    var body: some View {
        HStack(spacing: 8) {
            Button { on ? app.hush() : play() } label: {
                (on ? Icon.pause : .play).frame(width: 24, height: 24).frame(width: 34, height: 44).contentShape(.rect)
            }
            .buttonStyle(.plain).accessibilityLabel(on ? "Pause" : "Play").accessibilityIdentifier("play \(clip)")
            wave
            Text(time).font(.archivo(13, 700)).monospacedDigit().foregroundStyle(Color.soft).frame(minWidth: 28, alignment: .trailing).accessibilityHidden(true)
        }
    }

    private var wave: some View {
        GeometryReader { space in
            let shown = Loudness.bars(bars, from: levels), past = length > 0 ? place / length : 0
            HStack(spacing: 2) {
                ForEach(shown.indices, id: \.self) { i in
                    Capsule().fill(Double(i) < past * Double(bars) ? Color.tomato : .ink.opacity(0.26))
                        .frame(maxWidth: .infinity).frame(height: max(3, space.size.height * (Self.shortest + shown[i] * 0.88)))
                }
            }
            .frame(maxHeight: .infinity)
            .overlay { Scrubber(moved: { scrub(to: $0 / space.size.width * length) }, letGo: letGo) }
        }
        .frame(height: height)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Voice note").accessibilityIdentifier("wave \(clip)")
        .accessibilityValue("\(place.formatted(.number.precision(.fractionLength(1)))) of \(length.formatted(.number.precision(.fractionLength(1)))) seconds")
        .accessibilityAdjustableAction { way in
            let wasOn = on, spot = place + (way == .increment ? Self.step : -Self.step)
            Task {
                guard await ready() else { return }
                app.notes.seek(to: spot, heard: !wasOn)
                if wasOn { play() }
            }
        }
    }

    private func scrub(to spot: Double) {
        let isFirst = dragged == nil
        dragged = spot
        if isFirst {
            resumes = on
            app.hush()
        }
        if !isFirst, app.notes.clip == clip { return app.notes.seek(to: spot, heard: true) }
        Task { if await ready() { app.notes.seek(to: dragged ?? spot, heard: true) } }
    }

    private func letGo() {
        dragged = nil
        if resumes { play() }
        resumes = false
    }
}

private struct Scrubber: UIViewRepresentable {
    let moved: (Double) -> Void
    let letGo: () -> Void

    func makeCoordinator() -> Hand { Hand() }

    func makeUIView(context: Context) -> UIView {
        let pad = UIView()
        let drag = UIPanGestureRecognizer(target: context.coordinator, action: #selector(Hand.dragged)), tap = UITapGestureRecognizer(target: context.coordinator, action: #selector(Hand.tapped))
        drag.delegate = context.coordinator
        pad.addGestureRecognizer(drag)
        pad.addGestureRecognizer(tap)
        return pad
    }

    func updateUIView(_ pad: UIView, context: Context) { (context.coordinator.moved, context.coordinator.letGo) = (moved, letGo) }

    final class Hand: NSObject, UIGestureRecognizerDelegate {
        var moved: (Double) -> Void = { _ in }, letGo: () -> Void = {}

        func gestureRecognizerShouldBegin(_ gesture: UIGestureRecognizer) -> Bool {
            guard let drag = gesture as? UIPanGestureRecognizer else { return true }
            let way = drag.velocity(in: drag.view)
            return abs(way.x) > abs(way.y)
        }

        @objc func dragged(_ drag: UIPanGestureRecognizer) {
            if drag.state == .began || drag.state == .changed { moved(drag.location(in: drag.view).x) } else { letGo() }
        }

        @objc func tapped(_ tap: UITapGestureRecognizer) {
            moved(tap.location(in: tap.view).x)
            letGo()
        }
    }
}
