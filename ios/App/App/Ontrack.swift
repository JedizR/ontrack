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
    let pluginMethods: [CAPPluginMethod] = ["theme", "allow", "remind", "share"].map { CAPPluginMethod(name: $0, returnType: CAPPluginReturnPromise) }
        + [CAPPluginMethod(name: "haptic", returnType: CAPPluginReturnNone)]

    override func load() {
        bridge?.notificationRouter.localNotificationHandler = self
        // ontrack://camera, write, weigh, train or progress: from a widget, the icon's menu, the control
        NotificationCenter.default.addObserver(forName: .capacitorOpenURL, object: nil, queue: .main) { [weak self] note in
            if let place = ((note.object as? [String: Any])?["url"] as? URL)?.host { self?.open(place) }
        }
        DispatchQueue.main.async { self.touch.ready() }
    }
    /// Kept until the page listens, so it also works when the tap started the app.
    private func open(_ place: String) { notifyListeners("open", data: ["place": place], retainUntilConsumed: true) }

    private let touch = Touch()
    /// Nothing goes back to the page: it does not wait for a tap to be felt.
    @objc func haptic(_ call: CAPPluginCall) {
        let kind = call.getString("kind") ?? "tap"
        DispatchQueue.main.async { self.touch.play(kind) }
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
    func didReceive(response: UNNotificationResponse) { open("camera") }

    // ----- the widget -----
    @objc func share(_ call: CAPPluginCall) {
        Shared.write(call.getString("json") ?? "")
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

/// What the thumb feels (haptic() in src/data/native.ts). The generators live as long as the app and are kept awake: one made
/// for a single tap is gone before the motor has spun up, and nothing is felt. iOS keeps them silent when System Haptics
/// is off in Settings.
private final class Touch {
    private let tick = UISelectionFeedbackGenerator(), note = UINotificationFeedbackGenerator()
    private let tap = UIImpactFeedbackGenerator(style: .medium), soft = UIImpactFeedbackGenerator(style: .soft), firm = UIImpactFeedbackGenerator(style: .heavy)
    private var last = 0.0

    func ready() { for g in [tick, note, tap, soft, firm] { g.prepare() } }

    func play(_ kind: String) {
        if kind == "ready" { return ready() }
        // ticks that waited while the page was busy would all play at once: only those a finger can tell apart do
        let now = CACurrentMediaTime()
        if kind == "tick" && now - last < 0.03 { return }
        last = now
        switch kind {
        case "tick": tick.selectionChanged()
        case "soft": soft.impactOccurred()
        case "firm": firm.impactOccurred()
        case "done": note.notificationOccurred(.success)
        case "no": note.notificationOccurred(.warning)
        default: tap.impactOccurred(intensity: 0.75)
        }
        ready()
    }
}
