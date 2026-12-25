import QuartzCore
import os

enum Stopwatch {
    static func note(_ what: String, _ seconds: Double) {
        #if DEBUG
        Logger(subsystem: "com.korirussell.menyou", category: "timing").notice("⏱ \(what, privacy: .public): \(seconds * 1000, format: .fixed(precision: 1), privacy: .public) ms")
        #endif
    }

    static func time<T>(_ what: String, _ work: () throws -> T) rethrows -> T {
        let start = CACurrentMediaTime()
        defer { note(what, CACurrentMediaTime() - start) }
        return try work()
    }
}

#if DEBUG
@MainActor
final class FreezeWatch {
    private var watcher: CFRunLoopObserver?
    private static let freeze = 0.05

    func start() {
        stop()
        var woke = CACurrentMediaTime()
        let moments: CFRunLoopActivity = [.afterWaiting, .beforeWaiting]
        watcher = CFRunLoopObserverCreateWithHandler(nil, moments.rawValue, true, .max) { _, moment in
            let now = CACurrentMediaTime()
            if moment == .beforeWaiting, now - woke > Self.freeze { Stopwatch.note("app was stuck", now - woke) }
            woke = now
        }
        CFRunLoopAddObserver(CFRunLoopGetMain(), watcher, .commonModes)
    }

    func stop() {
        if let watcher { CFRunLoopObserverInvalidate(watcher) }
        watcher = nil
    }
}
#endif
