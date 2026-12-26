import SwiftUI

struct RecordNote: View {
    @Environment(AppState.self) private var app
    @Environment(\.accessibilityReduceMotion) private var still
    let taping: Taping
    private static let deep = Color(light: 0xA32208, dark: 0xFFB3A0), smallest = 0.76, below = 126.0

    var body: some View {
        VStack(spacing: 0) {
            HStack(alignment: .top) {
                SheetTitle(words: taping.isStory ? "tell the story" : "say it out loud", size: 34)
                Button { app.closeTaping() } label: { Icon.close.frame(width: 20, height: 20).frame(width: 44, height: 44).background(Color.paper.opacity(0.6), in: .circle).contentShape(.circle) }
                    .accessibilityLabel("Close the recorder")
            }
            Spacer(minLength: 8)
            if case .talking(let start) = taping.stage {
                TimelineView(.animation) { clock in talking(for: min(taping.limit * Squeeze.most, max(0, clock.date.timeIntervalSince(start)))) }
            } else if let note = taping.note { hearing(note) } else { waiting }
            Spacer(minLength: 8)
            buttons.frame(minHeight: 84)
        }
        .buttonStyle(Tapped()).padding(.horizontal, 18).padding(.top, 20).padding(.bottom, 16)
        .onCloth(app.feed?.cloth(of: app.feed?.me ?? "") ?? Cloth.plain)
        .accessibilityAddTraits(.isModal)
    }

    private var face: Face { app.face(app.feed?.me ?? "") }

    private var waiting: some View {
        VStack(spacing: 10) {
            TalkRing(done: 0, face: face, mouth: nil, shrink: 1)
            VStack(spacing: 10) {
                number(Int(taping.limit), Color.ink)
                hint(taping.hint ?? "\(Int(taping.limit)) seconds in your normal voice. Keep going and it gets squeaky.", Color.ink)
            }
            .frame(height: Self.below, alignment: .top)
        }
    }

    private func talking(for seconds: Double) -> some View {
        let squeaky = seconds >= taping.limit, count = taping.count(at: seconds), color = squeaky ? Self.deep : Color.ink
        return VStack(spacing: 10) {
            TalkRing(done: seconds / (taping.limit * Squeeze.most), face: face, mouth: app.mouth, shrink: shrink(squeaky ? seconds / taping.limit : 1))
            VStack(spacing: 10) {
                number(count, color).modifier(Pop(on: !still && (count <= 3 || squeaky && count == Int(taping.limit)), beat: squeaky ? count : -count, size: squeaky ? 1.35 : 1.18))
                hint(taping.line(at: seconds), color)
            }
            .frame(height: Self.below, alignment: .top)
        }
        .sensoryFeedback(.impact(weight: .light), trigger: squeaky ? count <= 3 ? count : 0 : -1)
    }

    private func hearing(_ note: VoiceNote) -> some View {
        let length = note.ms / 1000, color = note.isSqueezed ? Self.deep : Color.ink
        return VStack(spacing: 10) {
            TalkRing(done: app.notes.place(in: Taping.clip) / max(0.1, length) * (note.isSqueezed ? 1 : 0.5), face: face, mouth: app.mouth, shrink: shrink(note.rate))
            VStack(spacing: 10) {
                ScrubWave(clip: Taping.clip, levels: note.levels, length: length, bars: 34, height: 60, ready: { load(note) }, play: { app.play(note.sound, as: Taping.clip, levels: note.levels) }).frame(height: 62)
                hint((taping.stoppedItself ? "time! " : "") + (note.isSqueezed ? "\(seconds(note.talkedMs)) seconds squeezed into \(seconds(note.ms)). Drag the wave." : "your normal voice. Drag the wave to jump."), color)
            }
            .frame(height: Self.below, alignment: .top)
        }
    }

    @ViewBuilder private var buttons: some View {
        switch taping.stage {
        case .hearing:
            HStack(spacing: 22) {
                Button { app.redoTaping() } label: { Text("Redo").font(.archivo(16, 800)).frame(minWidth: 64, minHeight: 48).contentShape(.rect) }
                Button { app.sendTaping() } label: { Text(taping.isStory ? "Add to dish" : "Send").font(.archivo(16, 800)).foregroundStyle(.paper).padding(.horizontal, 22).frame(minHeight: 48).background(Color.ink, in: .capsule).contentShape(.capsule) }
            }
        case .talking: round(.stop, "Stop recording") { app.stopTaping() }
        default: round(.mic, "Record") { app.startTaping() }.disabled(isBusy).opacity(isBusy ? 0.35 : 1)
        }
    }

    private var isBusy: Bool {
        switch taping.stage {
        case .asking, .squeezing: true
        default: false
        }
    }

    private func round(_ icon: Icon, _ name: String, _ tap: @escaping () -> Void) -> some View {
        Button(action: tap) { icon.frame(width: 32, height: 32).foregroundStyle(.white).frame(width: 76, height: 76).background(Color.tomato, in: .circle).contentShape(.circle) }.accessibilityLabel(name)
    }

    private func number(_ count: Int, _ color: Color) -> some View {
        Text("\(count)").font(Font(Archivo.cut(72, weight: 900))).monospacedDigit().foregroundStyle(color).frame(height: 62).accessibilityLabel("\(count) seconds left")
    }

    private func hint(_ words: String, _ color: Color) -> some View {
        Text(words).font(.archivo(16, 700)).foregroundStyle(color).multilineTextAlignment(.center).lineLimit(2).minimumScaleFactor(0.8).frame(minHeight: 44, alignment: .top)
    }

    private func shrink(_ rate: Double) -> Double { still ? 1 : 1 - (1 - Self.smallest) * min(1, max(0, rate - 1)) }
    private func seconds(_ ms: Double) -> String { (ms / 1000).formatted(.number.precision(.fractionLength(1))) }

    private func load(_ note: VoiceNote) -> Bool { (try? app.notes.load(note.sound, as: Taping.clip, levels: note.levels)) != nil }
}

private struct Pop: ViewModifier {
    let on: Bool
    let beat: Int
    let size: Double

    func body(content: Content) -> some View {
        content.keyframeAnimator(initialValue: 1.0, trigger: on ? beat : 0) { words, scale in words.scaleEffect(scale) } keyframes: { _ in
            LinearKeyframe(on ? size : 1, duration: 0.01)
            CubicKeyframe(1, duration: 0.25)
        }
    }
}
