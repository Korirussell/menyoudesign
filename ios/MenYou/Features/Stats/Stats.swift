import SwiftUI

struct Stats: Codable, Equatable {
    struct Fastest: Codable, Equatable { let dish: String, name: String?, at: String, seconds: Double }
    struct Time: Codable, Equatable { let part: String, plates: Int, usual: Double }
    let fastest: Fastest?
    let usual: Double?
    let firstBites, devoursGot, devoursGiven: Int
    let times: [Time]

    var isEmpty: Bool { fastest == nil && usual == nil && firstBites + devoursGot + devoursGiven == 0 }

    var tip: String {
        guard let best = times.first, let worst = times.last, best != worst else { return "Post 4 times at two different times of day and you'll see when your food goes fastest." }
        let faster = worst.usual / max(1, best.usual)
        if faster < 1.2 { return "Your food goes about as fast at any time of day." }
        let much = faster < 1.8 ? "faster than" : faster < 2.5 ? "twice as fast as" : "\(Int(faster.rounded())) times as fast as"
        return "Your \(best.part) posts get eaten \(much) your \(worst.part) ones."
    }
}

private extension Double {
    var short: (number: String, unit: String) {
        let whole = max(1, Int(self))
        return whole < 60 ? ("\(whole)", "sec") : whole < 3600 ? ("\(whole / 60)", "min") : ("\(whole / 3600)", "hr")
    }
}

extension AppState {
    func countUp() async {
        guard let answer = try? await kitchen.ask("stats"), let mine = try? JSONDecoder().decode(Stats.self, from: answer) else { return }
        withAnimation { stats = mine }
    }
}

struct YourStats: View {
    let stats: Stats

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            BigTitle(words: "your stats")
            Text("Only you see this").font(.archivo(16, 600)).padding(.top, 8).padding(.bottom, 18)
            if stats.isEmpty {
                Text("Nothing to count yet. Post something and see how fast it goes.").font(.archivo(17, 600)).lineSpacing(2)
            } else {
                if let fastest = stats.fastest { row("Your fastest plate", fastest.name.flatMap { $0.isEmpty ? nil : $0 } ?? "The one with no name", fastest.seconds.short) }
                if let usual = stats.usual { row("Your usual plate", "The middle one of your last 30 days", usual.short) }
                row("First bites", "You got there before anyone", ("\(stats.firstBites)", ""))
                row("Devours you got", "You gave out \(stats.devoursGiven)", ("\(stats.devoursGot)", ""))
                Text(stats.tip).font(.archivo(17, 700)).lineSpacing(2).frame(maxWidth: .infinity, alignment: .leading)
                    .padding(.horizontal, 16).padding(.vertical, 14).background(Color.paper, in: .rect(cornerRadius: 22)).padding(.top, 10)
            }
        }
    }

    private func row(_ name: String, _ more: String, _ value: (number: String, unit: String)) -> some View {
        HStack(alignment: .center, spacing: 12) {
            VStack(alignment: .leading, spacing: 2) {
                Text(name).font(.archivo(18, 700))
                Text(more).font(.archivo(14.5)).opacity(0.85).lineLimit(2)
            }
            Spacer(minLength: 0)
            HStack(alignment: .firstTextBaseline, spacing: 5) {
                Text(value.number).font(Font(Archivo.giant(46))).tracking(-2.8)
                if !value.unit.isEmpty { Text(value.unit).font(Font(Archivo.giant(26))).tracking(-1.2) }
            }
            .fixedSize()
        }
        .padding(.vertical, 12).padding(.horizontal, 2)
        .overlay(alignment: .top) { Rectangle().fill(Color.ink).frame(height: 1.6) }
        .accessibilityElement(children: .combine)
    }
}
