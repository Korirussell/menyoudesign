import Foundation
import Security

enum ChefKey {
    #if DEBUG
    private static let madeUp = "made-up"
    static var isMadeUp: Bool {
        get { read(madeUp) != nil }
        set { write(newValue ? madeUp : nil, as: madeUp) }
    }
    private static func own(_ name: String) -> String { name != madeUp && isMadeUp ? madeUp + "-" + name : name }
    #else
    static let isMadeUp = false
    private static func own(_ name: String) -> String { name }
    #endif

    private static func slot(_ name: String) -> [CFString: Any] { [kSecClass: kSecClassGenericPassword, kSecAttrService: "com.korirussell.menyou", kSecAttrAccount: own(name)] }

    private static func read(_ name: String) -> String? {
        var found: CFTypeRef?
        SecItemCopyMatching(slot(name).merging([kSecReturnData: true]) { $1 } as CFDictionary, &found)
        return (found as? Data).map { String(decoding: $0, as: UTF8.self) }
    }

    private static func write(_ words: String?, as name: String) {
        SecItemDelete(slot(name) as CFDictionary)
        guard let words else { return }
        SecItemAdd(slot(name).merging([kSecValueData: Data(words.utf8), kSecAttrAccessible: kSecAttrAccessibleAfterFirstUnlock]) { $1 } as CFDictionary, nil)
    }

    static var saved: String? {
        get { read("chef-key") }
        set {
            write(newValue, as: "chef-key")
            if newValue != nil { forgetJoin() }
        }
    }

    static func startedJoin(_ group: String) -> String? {
        guard let started = read("join-id")?.split(separator: " "), started.count == 2, started[0] == group else { return nil }
        return String(started[1])
    }

    static func joinId(for group: String) -> String {
        if let started = startedJoin(group) { return started }
        let new = UUID().uuidString
        write(group + " " + new, as: "join-id")
        return new
    }

    static func forgetJoin() { write(nil, as: "join-id") }

    static func tidy(_ text: String) -> String { text.uppercased().filter { $0.isASCII && ($0.isLetter || $0.isNumber) } }
}
