import Speech

enum Transcript {
    private static let longest = 300, patience = 8.0

    private static var ear: SFSpeechRecognizer? { SFSpeechRecognizer().flatMap { $0.supportsOnDeviceRecognition ? $0 : nil } }
    static var shouldAsk: Bool { SFSpeechRecognizer.authorizationStatus() == .notDetermined && ear != nil }

    static func ask() async { await withCheckedContinuation { done in SFSpeechRecognizer.requestAuthorization { _ in done.resume() } } }

    static func words(in sound: Data) async -> String? {
        guard SFSpeechRecognizer.authorizationStatus() == .authorized, let ear else { return nil }
        let tape = URL.temporaryDirectory.appending(path: "\(UUID().uuidString).m4a")
        defer { try? FileManager.default.removeItem(at: tape) }
        guard (try? sound.write(to: tape)) != nil else { return nil }
        let request = SFSpeechURLRecognitionRequest(url: tape)
        request.requiresOnDeviceRecognition = true
        request.shouldReportPartialResults = false
        let answer = Answer()
        let task = ear.recognitionTask(with: request) { result, error in
            if let result, result.isFinal { answer.give(result.bestTranscription.formattedString) } else if error != nil { answer.give(nil) }
        }
        DispatchQueue.global().asyncAfter(deadline: .now() + patience) { answer.give(nil) }
        let words = await answer.wait()?.trimmingCharacters(in: .whitespacesAndNewlines).fitting(longest)
        task.cancel()
        return words?.isEmpty == false ? words : nil
    }

    private final class Answer: @unchecked Sendable {
        private let lock = NSLock()
        private var given: String??, waiting: CheckedContinuation<String?, Never>?

        func give(_ words: String?) {
            lock.withLock {
                guard given == nil else { return }
                given = .some(words)
                waiting?.resume(returning: words)
                waiting = nil
            }
        }

        func wait() async -> String? {
            await withCheckedContinuation { done in
                lock.withLock { if let given { done.resume(returning: given) } else { waiting = done } }
            }
        }
    }
}
