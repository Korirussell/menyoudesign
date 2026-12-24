import AppIntents

struct ChompIntent: AppIntent {
    static let title: LocalizedStringResource = "Chomp"
    static let isDiscoverable = false
    @Parameter(title: "Dish") var dish: String
    @Parameter(title: "Size") var size: String

    init() {}
    init(dish: String, size: BiteSize) {
        self.dish = dish
        self.size = size.rawValue
    }

    func perform() async throws -> some IntentResult {
        try await WidgetKitchen.kitchen.ask("bite", ["dish": dish, "size": size])
        return .result()
    }
}
