// What the pages ask of the iPhone (src/data/native.ts).
import Capacitor
import SafariServices
import UserNotifications
import WebKit
import WidgetKit

@objc(OntrackPlugin)
final class OntrackPlugin: CAPPlugin, CAPBridgedPlugin, NotificationHandlerProtocol {
    let identifier = "OntrackPlugin"
    let jsName = "Ontrack"
    let pluginMethods: [CAPPluginMethod] = ["haptic", "theme", "allow", "remind", "share"].map { CAPPluginMethod(name: $0, returnType: CAPPluginReturnPromise) }

    override func load() {
        bridge?.notificationRouter.localNotificationHandler = self
        // ontrack://camera, from the widget
        NotificationCenter.default.addObserver(forName: .capacitorOpenURL, object: nil, queue: .main) { [weak self] note in
            if ((note.object as? [String: Any])?["url"] as? URL)?.host == "camera" { self?.openCamera() }
        }
    }
    /// Kept until the page listens, so it also works when the tap started the app.
    private func openCamera() { notifyListeners("camera", data: [:], retainUntilConsumed: true) }

    @objc func haptic(_ call: CAPPluginCall) {
        let done = call.getString("kind") == "done"
        DispatchQueue.main.async {
            if done { UINotificationFeedbackGenerator().notificationOccurred(.success) } else { UIImpactFeedbackGenerator(style: .light).impactOccurred() }
        }
        call.resolve()
    }

    /// The app's own light or dark, for what iOS draws: the keyboard, sheets, the shade behind the clock.
    @objc func theme(_ call: CAPPluginCall) {
        let style: UIUserInterfaceStyle = switch call.getString("theme") { case "light": .light; case "dark": .dark; default: .unspecified }
        DispatchQueue.main.async { self.bridge?.viewController?.view.window?.overrideUserInterfaceStyle = style }
        call.resolve()
    }

    // ----- the lunch nudge -----
    @objc func allow(_ call: CAPPluginCall) {
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound]) { ok, _ in call.resolve(["ok": ok]) }
    }
    /// One notification a day at this time; no time, none.
    @objc func remind(_ call: CAPPluginCall) {
        let center = UNUserNotificationCenter.current()
        guard let hour = call.getInt("hour"), let minute = call.getInt("minute") else {
            center.removeAllPendingNotificationRequests()
            return call.resolve()
        }
        let content = UNMutableNotificationContent()
        content.title = call.getString("title") ?? ""
        content.body = call.getString("body") ?? ""
        content.sound = .default
        let daily = UNCalendarNotificationTrigger(dateMatching: DateComponents(hour: hour, minute: minute), repeats: true)
        center.add(UNNotificationRequest(identifier: "lunch", content: content, trigger: daily)) // replaces the last one
        call.resolve()
    }
    func willPresent(notification: UNNotification) -> UNNotificationPresentationOptions { [] } // the app is already open
    func didReceive(response: UNNotificationResponse) { openCamera() }

    // ----- the widget -----
    @objc func share(_ call: CAPPluginCall) {
        let group = Bundle.main.object(forInfoDictionaryKey: "AppGroup") as? String
        UserDefaults(suiteName: group)?.set(call.getString("json"), forKey: "day")
        WidgetCenter.shared.reloadAllTimelines()
        call.resolve()
    }

    // ----- links -----
    /// The app's own pages in a new window (privacy, terms) are read from the site, in a sheet over the app. Capacitor
    /// already sends every other new window, and mail, to Safari and Mail.
    override func shouldOverrideLoad(_ action: WKNavigationAction) -> NSNumber? {
        guard action.targetFrame == nil, let url = action.request.url, url.host == bridge?.config.serverURL.host,
              let page = URL(string: "https://ontrack-black.vercel.app\(url.path)") else { return nil }
        bridge?.viewController?.present(SFSafariViewController(url: page), animated: true)
        return true
    }
}
