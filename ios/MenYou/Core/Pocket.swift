import Foundation

extension UserDefaults {
    #if DEBUG
    static let madeUp = "made-up"
    private static let other = UserDefaults(suiteName: madeUp)!
    static var pocket: UserDefaults { ChefKey.isMadeUp ? other : .standard }
    #else
    static let pocket = UserDefaults.standard
    #endif
}
