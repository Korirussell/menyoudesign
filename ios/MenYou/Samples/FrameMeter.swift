#if DEBUG
import UIKit

@MainActor
final class FrameMeter: NSObject {
    static let shared = FrameMeter()
    private static let late = 0.025
    private var last = 0.0, frames = 0, slow: [Int] = [], since = 0.0

    func start() { CADisplayLink(target: self, selector: #selector(tick)).add(to: .main, forMode: .common) }

    @objc private func tick(_ link: CADisplayLink) {
        let now = CACurrentMediaTime()
        defer { last = now }
        guard last > 0 else { since = now; return }
        frames += 1
        if now - last > Self.late { slow.append(Int((now - last) * 1000)) }
        guard now - since > 1 else { return }
        print("METER \(frames) frames in \(Int((now - since) * 1000)) ms, late \(slow)")
        fflush(stdout)
        (frames, slow, since) = (0, [], now)
    }
}
#endif
