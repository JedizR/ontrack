// The iPhone app: one web view over the whole screen, showing the pages `pnpm ios:build` copied in (docs/IOS.md).
import Capacitor
import SwiftUI
import WebKit

@main
struct OntrackApp: App {
    var body: some Scene {
        WindowGroup {
            Pages()
                .ignoresSafeArea()
                .onOpenURL { SceneDelegateProxy.shared.handle(openURL: $0) }
        }
    }
}

private struct Pages: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> CAPBridgeViewController { PagesController() }
    func updateUIViewController(_ controller: CAPBridgeViewController, context: Context) {}
}

private final class PagesController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(OntrackPlugin())
        // the page's own colour until it has painted, so nothing flashes; and it pulls past its ends as any app does
        webView?.backgroundColor = UIColor(named: "Canvas")
        webView?.scrollView.backgroundColor = UIColor(named: "Canvas")
        webView?.scrollView.bounces = true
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
