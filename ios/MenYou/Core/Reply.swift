import Foundation

@MainActor
final class Reply<Answer> {
    private var waiting: CheckedContinuation<Answer?, Never>?
    private var patience: Task<Void, Never>?
    var isDue: Bool { waiting != nil }

    func wait(_ limit: Duration, for ask: () -> Void) async -> Answer? {
        give(nil)
        return await withCheckedContinuation {
            waiting = $0
            patience = Task {
                try? await Task.sleep(for: limit)
                if !Task.isCancelled { give(nil) }
            }
            ask()
        }
    }

    func give(_ answer: Answer?) {
        patience?.cancel()
        waiting?.resume(returning: answer)
        waiting = nil
    }
}
