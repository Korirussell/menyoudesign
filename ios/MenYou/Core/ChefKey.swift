import Foundation
import Security

enum ChefKey {
    private static let slot: [CFString: Any] = [kSecClass: kSecClassGenericPassword, kSecAttrService: "com.korirussell.menyou", kSecAttrAccount: "chef-key"]

    static var saved: String? {
        get {
            var found: CFTypeRef?
            SecItemCopyMatching(slot.merging([kSecReturnData: true]) { $1 } as CFDictionary, &found)
            return (found as? Data).map { String(decoding: $0, as: UTF8.self) }
        }
        set {
            SecItemDelete(slot as CFDictionary)
            guard let newValue else { return }
            SecItemAdd(slot.merging([kSecValueData: Data(newValue.utf8), kSecAttrAccessible: kSecAttrAccessibleAfterFirstUnlock]) { $1 } as CFDictionary, nil)
        }
    }

    static func tidy(_ text: String) -> String { text.uppercased().filter { $0.isASCII && ($0.isLetter || $0.isNumber) } }
}
