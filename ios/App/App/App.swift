// The iPhone app: one web view over the whole screen, showing the pages `pnpm ios:build` copied in (docs/IOS.md).
import Capacitor
import ObjectiveC
import SwiftUI
import WebKit

@main
struct OntrackApp: App {
    @UIApplicationDelegateAdaptor private var delegate: Delegate
    init() { AddMeal.open = { open("camera") } }

    var body: some Scene {
        WindowGroup {
            Pages()
                .ignoresSafeArea()
                .onOpenURL { SceneDelegateProxy.shared.handle(openURL: $0) }
        }
    }
}

/// A place in the app, by its link; kept until the pages are up, so it also works when it started the app.
private func open(_ place: String) { SceneDelegateProxy.shared.handle(openURL: URL(string: "ontrack://\(place)")!) }

/// The menu of the app's icon (UIApplicationShortcutItems in Info.plist): each item's type is the place it opens. SwiftUI
/// has no way to hear it, so the scene has a delegate; the window stays SwiftUI's.
private final class Delegate: NSObject, UIApplicationDelegate {
    func application(_ application: UIApplication, configurationForConnecting session: UISceneSession, options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        if let item = options.shortcutItem { open(item.type) }
        let scene = UISceneConfiguration(name: nil, sessionRole: session.role)
        scene.delegateClass = SceneDelegate.self
        return scene
    }
}
private final class SceneDelegate: NSObject, UIWindowSceneDelegate {
    func windowScene(_ scene: UIWindowScene, performActionFor item: UIApplicationShortcutItem) async -> Bool { open(item.type); return true }
}

private struct Pages: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> CAPBridgeViewController { PagesController() }
    func updateUIViewController(_ controller: CAPBridgeViewController, context: Context) {}
}

private final class PagesController: CAPBridgeViewController {
    override func webViewConfiguration(for instanceConfiguration: InstanceConfiguration) -> WKWebViewConfiguration {
        let config = super.webViewConfiguration(for: instanceConfiguration)
        config.preferences.drawAtFullRate()
        return config
    }
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(OntrackPlugin())
        // the page's own colour until it has painted, so nothing flashes; and it pulls past its ends as any app does
        webView?.backgroundColor = UIColor(named: "Canvas")
        webView?.scrollView.backgroundColor = UIColor(named: "Canvas")
        webView?.scrollView.bounces = true
        webView?.hideFormBar()
    }
}

extension WKWebView {
    /// iOS lays a bar with two arrows and a tick over the keyboard of every page. No app has it: the view that takes the
    /// typing gets a class of its own that answers with none. A tap beside the field puts the keyboard away (src/ui/keyboard.ts).
    fileprivate func hideFormBar() {
        guard let view = scrollView.subviews.first(where: { String(describing: type(of: $0)).hasPrefix("WKContent") }), let was: AnyClass = object_getClass(view) else { return }
        let bar = #selector(getter: UIResponder.inputAccessoryView)
        guard let made = objc_allocateClassPair(was, "OntrackTyping", 0), let method = class_getInstanceMethod(was, bar) else { return }
        let none: @convention(block) (AnyObject) -> UIView? = { _ in nil }
        class_addMethod(made, bar, imp_implementationWithBlock(none), method_getTypeEncoding(method))
        objc_registerClassPair(made)
        object_setClass(view, made)
    }
}

extension WKPreferences {
    /// A page is held to 60 frames a second, even on a 120 Hz screen; this lets it follow the screen (with
    /// CADisableMinimumFrameDurationOnPhone in Info.plist). When iOS no longer has the switch, nothing happens.
    // shortcut: a private switch, fine in an app installed by hand; take it out before the App Store, and pages run at 60
    fileprivate func drawAtFullRate() {
        let list = NSSelectorFromString("_features"), set = NSSelectorFromString("_setEnabled:forFeature:")
        guard WKPreferences.responds(to: list), responds(to: set), let features = WKPreferences.perform(list)?.takeUnretainedValue() as? [NSObject],
              let cap = features.first(where: { $0.value(forKey: "key") as? String == "PreferPageRenderingUpdatesNear60FPSEnabled" }) else { return }
        typealias Setter = @convention(c) (NSObject, Selector, Bool, NSObject) -> Void
        unsafeBitCast(method(for: set), to: Setter.self)(self, set, false, cap)
    }
}

extension WebViewDelegationHandler {
    // iOS has already asked for the location; the web view would ask again, naming "localhost"
    @available(iOS 27.0, *)
    @objc(webView:requestGeolocationPermissionForOrigin:initiatedByFrame:decisionHandler:)
    func webView(_ webView: WKWebView, geolocationFor origin: WKSecurityOrigin, frame: WKFrameInfo, decisionHandler: @escaping (WKPermissionDecision) -> Void) {
        decisionHandler(frame.isMainFrame && origin.host == bridge?.config.localURL.host ? .grant : .deny)
    }
}
