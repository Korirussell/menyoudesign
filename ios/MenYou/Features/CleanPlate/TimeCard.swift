import SwiftUI

struct TimeCard: View {
    struct Result: Equatable { let dish: String, seconds: Double, isGold: Bool, small, more: String }
    @Environment(\.accessibilityReduceMotion) private var still
    let result: Result

    var body: some View {
        let took = result.seconds.took
        VStack(alignment: .leading, spacing: 0) {
            Text(result.small.loose).font(Font(Archivo.cut(22, weight: 800))).tracking(-0.7)
            HStack(alignment: .firstTextBaseline, spacing: 8) {
                Text(took.number).font(Font(Archivo.giant(128))).tracking(-9)
                Text(took.unit).font(Font(Archivo.giant(50))).tracking(-2.8)
            }
            .lineLimit(1).fixedSize().padding(.leading, -5).frame(height: 104).padding(.vertical, 2)
            if !result.more.isEmpty { Text(result.more).font(.archivo(16, 600)).fixedSize(horizontal: false, vertical: true).frame(maxWidth: 330, alignment: .leading) }
        }
        .dynamicTypeSize(.large)
        .frame(maxWidth: .infinity, alignment: .leading)
        .contentShape(.rect)
        .transition(still ? .opacity : .move(edge: .bottom).combined(with: .opacity))
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("\(result.small) \(result.seconds.spoken). \(result.more)")
        .accessibilityAddTraits(.isButton)
    }
}

extension Double {
    var took: (number: String, unit: String) {
        let whole = max(1, Int(self)), minutes = whole / 60
        return minutes > 0 ? ("\(minutes)", minutes == 1 ? "minute" : "minutes") : ("\(whole)", whole == 1 ? "second" : "seconds")
    }
    var spoken: String { "\(took.number) \(took.unit)" }
}

extension AppState {
    private static let cardStays = Duration.milliseconds(5200)

    func showTime(of dish: Dish, in heat: Heat) {
        guard let seconds = heat.cleanIn, let feed else { return }
        let gold = feed.gold(in: heat), isGold = gold?.dish == dish.id, done = dish.isDrink ? "finished" : "ate", group = feed.name(of: heat)
        let small = isGold ? (group.map { "\($0)'s fastest this week" } ?? "fastest plate this week") : group.map { "\($0) \(done) it in" } ?? (dish.isDrink ? "finished in" : "eaten in")
        let first = dish.bites.first.map { "\($0 == feed.me ? "You" : name(of: $0)) got the first \(dish.fare.bite)." } ?? ""
        let more = isGold ? (beaten[heat.group ?? ""].map { "The old best was \($0.spoken). " } ?? "") + "It stays gold until somebody beats it." : (gold.map { "This week's gold is \($0.seconds.spoken). " } ?? "") + first
        cardTask?.cancel()
        withAnimation(.spring(duration: 0.45, bounce: 0.3)) { card = TimeCard.Result(dish: dish.id, seconds: seconds, isGold: isGold, small: small, more: more) }
        cardTask = Task {
            try? await Task.sleep(for: Self.cardStays)
            if !Task.isCancelled { putCardAway() }
        }
    }

    func putCardAway() {
        cardTask?.cancel()
        withAnimation(.easeOut(duration: 0.3)) { card = nil }
    }

    func rememberBest(before: Feed?, now: Feed) {
        func golds(_ feed: Feed?) -> [(group: String, gold: Gold)] { feed?.groups?.compactMap { crew in crew.gold.map { (crew.id, $0) } } ?? (feed?.gold.map { [("", $0)] } ?? []) }
        for (group, new) in golds(now) {
            guard let old = golds(before).first(where: { $0.group == group })?.gold, old.dish != new.dish, new.seconds < old.seconds else { continue }
            beaten[group] = old.seconds
        }
    }
}
