import UIKit
import WebKit

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    func application(_ application: UIApplication,
                     configurationForConnecting connectingSceneSession: UISceneSession,
                     options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let configuration = UISceneConfiguration(name: "Game", sessionRole: connectingSceneSession.role)
        configuration.delegateClass = GameScene.self
        return configuration
    }
}

final class GameScene: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
        guard let scene = scene as? UIWindowScene else { return }
        let window = UIWindow(windowScene: scene)
        window.rootViewController = GameController()
        self.window = window
        window.makeKeyAndVisible()
    }
}

final class GameBridge: NSObject, WKScriptMessageHandler {
    static let progressKey = "forest-expedition-v2"

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame,
              message.frameInfo.request.url?.isFileURL == true,
              let value = message.body as? String else { return }
        switch message.name {
        case "saveGame":
            guard value.utf8.count < 32_768,
                  let data = value.data(using: .utf8),
                  let snapshot = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
                  snapshot["version"] as? Int == 6 else { return }
            UserDefaults.standard.set(value, forKey: Self.progressKey)
        default:
            return
        }
    }
}

final class GameController: UIViewController, WKNavigationDelegate {
    private let bridge = GameBridge()
    private lazy var game: WKWebView = {
        let config = WKWebViewConfiguration()
        let content = config.userContentController
        content.add(bridge, name: "saveGame")
        config.mediaTypesRequiringUserActionForPlayback = []
        if let saved = UserDefaults.standard.string(forKey: GameBridge.progressKey),
           let encoded = try? JSONEncoder().encode(saved),
           let literal = String(data: encoded, encoding: .utf8) {
            let restore = WKUserScript(source: "window.__gameSave = " + literal,
                                       injectionTime: .atDocumentStart, forMainFrameOnly: true)
            content.addUserScript(restore)
        }
        return WKWebView(frame: .zero, configuration: config)
    }()
    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }

    override func loadView() {
        view = game
        game.isOpaque = false
        game.backgroundColor = UIColor(red: 1, green: 0.985, blue: 0.93, alpha: 1)
        game.scrollView.contentInsetAdjustmentBehavior = .never
        game.scrollView.bounces = false
        game.navigationDelegate = self
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        loadGame()
    }

    private func loadGame() {
        guard let url = Bundle.main.url(forResource: "game", withExtension: "html") else { return }
        game.loadFileURL(url, allowingReadAccessTo: url)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        let controller = game.configuration.userContentController
        controller.removeAllUserScripts()
        if let value = UserDefaults.standard.string(forKey: GameBridge.progressKey),
           let data = try? JSONEncoder().encode(value),
           let literal = String(data: data, encoding: .utf8) {
            controller.addUserScript(WKUserScript(source: "window.__gameSave = " + literal,
                                                  injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        loadGame()
    }
}
