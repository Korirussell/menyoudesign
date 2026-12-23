import AppIntents

struct ChompIntent: AppIntent {
    static let title: LocalizedStringResource = "Chomp"
    static let isDiscoverable = false
    @Parameter(title: "Dish") var dish: String

    init() {}
    init(dish: String) { self.dish = dish }

    func perform() async throws -> some IntentResult {
        try await WidgetKitchen.kitchen.ask("bite", ["dish": dish, "size": BiteSize.chomp.rawValue])
        return .result()
    }
}
