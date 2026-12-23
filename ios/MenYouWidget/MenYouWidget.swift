import SwiftUI
import WidgetKit

@main
struct FreshFromTheKitchen: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "FreshFromTheKitchen", provider: Waiter()) { serving in
            ServingView(moment: serving.moment)
                .foregroundStyle(Color.ink).dynamicTypeSize(.large)
                .containerBackground(Color.card, for: .widget)
        }
        .configurationDisplayName("Fresh from the kitchen")
        .description("Your friends' newest dish. Take a chomp right here.")
        .supportedFamilies([.systemSmall])
        .contentMarginsDisabled()
    }
}

struct Waiter: TimelineProvider {
    private static let checkEvery = 30 * 60.0

    func placeholder(in context: Context) -> Serving { Serving(moment: .quiet) }

    func getSnapshot(in context: Context, completion: @escaping (Serving) -> Void) {
        Task { completion(Serving(moment: await WidgetKitchen.newest())) }
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<Serving>) -> Void) {
        Task { completion(Timeline(entries: [Serving(moment: await WidgetKitchen.newest())], policy: .after(.now + Self.checkEvery))) }
    }
}

struct Serving: TimelineEntry {
    enum Moment { case dish(Plated), quiet, signedOut }
    let date = Date.now
    let moment: Moment
}

struct Plated {
    let dish: Dish
    let cook: String
    let image: UIImage?
    let chomped, clean: Bool
}
