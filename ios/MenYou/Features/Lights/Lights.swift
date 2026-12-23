import AudioToolbox
import UIKit

@MainActor
enum Lights {
    static let key = "lightsOn"
    private static let click: SystemSoundID = 1104, fade = 0.25

    static func turn(_ change: () -> Void) {
        AudioServicesPlaySystemSound(click)
        let window = UIApplication.shared.connectedScenes.lazy.compactMap { ($0 as? UIWindowScene)?.keyWindow }.first
        let before = window?.snapshotView(afterScreenUpdates: false)
        if let window, let before {
            before.isUserInteractionEnabled = false
            window.addSubview(before)
        }
        change()
        UIView.animate(withDuration: fade, delay: 0.03, options: .curveEaseInOut) { before?.alpha = 0 } completion: { _ in before?.removeFromSuperview() }
    }
}
