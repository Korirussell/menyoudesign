import SwiftUI

struct KnownGrin: Codable, Equatable {
    static let key = "grin"
    let face: String
    let grin: Grin?

    static func kept(for face: String) -> KnownGrin? {
        UserDefaults.pocket.data(forKey: key).flatMap { try? JSONDecoder().decode(KnownGrin.self, from: $0) }.flatMap { $0.face == face ? $0 : nil }
    }

    func keep() { UserDefaults.pocket.set(try? JSONEncoder().encode(self), forKey: Self.key) }
}

extension AppState {
    var myGrin: Grin? { knownGrin?.face == me?.open ? knownGrin?.grin : nil }

    func findMyGrin() async {
        guard let path = me?.open, let face = pantry.images[path]?.cgImage, knownGrin?.face != path else { return }
        #if targetEnvironment(simulator)
        knownGrin = KnownGrin(face: path, grin: ProcessInfo.processInfo.arguments.contains("-noMouth") ? nil : .sample)
        #else
        if let kept = KnownGrin.kept(for: path) { return knownGrin = kept }
        let search = await Task.detached(priority: .userInitiated) { Result { try Grin.find(in: face) } }.value
        guard case .success(let grin) = search, me?.open == path else { return }
        knownGrin = KnownGrin(face: path, grin: grin)
        knownGrin?.keep()
        #endif
    }
}
