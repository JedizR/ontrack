// In both the app and the widget: the numbers one leaves for the other, and the "Add a meal" action.
import AppIntents
import Security

/// The day as JSON (src/data/widget.ts), kept in the keychain group both are signed with (Ontrack.entitlements). A free
/// Apple ID can sign that; an App Group it cannot.
enum Shared {
    private static let item: [CFString: Any] = [kSecClass: kSecClassGenericPassword, kSecAttrService: "widget", kSecAttrAccount: "day"]

    static func write(_ json: String) {
        // the Lock Screen reads it too, so it opens with the phone's first unlock; it never leaves this phone
        let value: [CFString: Any] = [kSecValueData: Data(json.utf8), kSecAttrAccessible: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly]
        var status = SecItemUpdate(item as CFDictionary, value as CFDictionary)
        if status == errSecItemNotFound { status = SecItemAdd(item.merging(value) { $1 } as CFDictionary, nil) }
        if status != errSecSuccess { NSLog("Ontrack: the widget's numbers were not saved, %d", status) }
    }
    static func read() -> Data? {
        var found: CFTypeRef?
        SecItemCopyMatching(item.merging([kSecReturnData: true]) { $1 } as CFDictionary, &found)
        return found as? Data
    }
}

/// Opens the camera, from Control Center, the Lock Screen, the Action button or Shortcuts. It runs in the app, which says how.
struct AddMeal: AppIntent {
    static let title: LocalizedStringResource = "Add a meal"
    static let description = IntentDescription("Opens the camera to take a photo of your meal.")
    static let openAppWhenRun = true
    @MainActor static var open: () -> Void = {}

    @MainActor func perform() async throws -> some IntentResult { Self.open(); return .result() }
}
