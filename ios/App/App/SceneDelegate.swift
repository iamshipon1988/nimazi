import WidgetKit
import ActivityKit
import UIKit
import Capacitor

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        window = UIWindow(windowScene: windowScene)
        window?.rootViewController = NimaziViewController()
        window?.makeKeyAndVisible()

        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}

private final class NimaziViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(SeasonalIconPlugin())
        bridge?.registerPluginInstance(CalendarSharePlugin())
        bridge?.registerPluginInstance(FastWidgetPlugin())
    }
}

@objc(SeasonalIconPlugin)
public class SeasonalIconPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "SeasonalIconPlugin"
    public let jsName = "SeasonalIcon"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "apply", returnType: CAPPluginReturnPromise)
    ]

    @objc func apply(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let app = UIApplication.shared
            let choice = call.getString("icon") ?? ""
            let custom = ["Midnight", "Dusk"].contains(choice) ? choice : nil
            let name = call.getBool("ramadan") == true ? "Ramadan" : custom
            guard app.supportsAlternateIcons, app.applicationState == .active else {
                call.reject("Icon changes unavailable")
                return
            }
            guard app.alternateIconName != name else {
                call.resolve()
                return
            }
            app.setAlternateIconName(name) { error in
                if let error = error {
                    call.reject(error.localizedDescription)
                } else {
                    call.resolve()
                }
            }
        }
    }
}

@objc(CalendarSharePlugin)
public class CalendarSharePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "CalendarSharePlugin"
    public let jsName = "CalendarShare"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "share", returnType: CAPPluginReturnPromise)
    ]

    @objc func share(_ call: CAPPluginCall) {
        guard let png = call.getString("png"), png.utf8.count <= 8_000_000,
              let data = Data(base64Encoded: png), let image = UIImage(data: data) else {
            call.reject("Invalid calendar image")
            return
        }
        DispatchQueue.main.async {
            guard let host = self.bridge?.viewController, host.presentedViewController == nil else {
                call.reject("Share sheet unavailable")
                return
            }
            let sheet = UIActivityViewController(activityItems: [image], applicationActivities: nil)
            if let popover = sheet.popoverPresentationController {
                popover.sourceView = host.view
                popover.sourceRect = CGRect(x: host.view.bounds.midX, y: host.view.bounds.midY, width: 1, height: 1)
                popover.permittedArrowDirections = []
            }
            host.present(sheet, animated: true) { call.resolve() }
        }
    }
}

@objc(FastWidgetPlugin)
public class FastWidgetPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "FastWidgetPlugin"
    public let jsName = "FastWidget"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "update", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "live", returnType: CAPPluginReturnPromise)
    ]
    @objc func update(_ call: CAPPluginCall) {
        let defaults = UserDefaults(suiteName: "group.com.nimazi.ios")
        defaults?.set(call.getArray("events", JSObject.self) ?? [], forKey: "fastEvents")
        defaults?.set(call.getString("empty"), forKey: "widgetEmpty")
        WidgetCenter.shared.reloadTimelines(ofKind: "RamadanTimes")
        call.resolve()
    }
    @objc func live(_ call: CAPPluginCall) {
        guard #available(iOS 16.2, *), let ms = call.getDouble("end"),
              ActivityAuthorizationInfo().areActivitiesEnabled else { call.reject("Unavailable"); return }
        let end = Date(timeIntervalSince1970: ms / 1000)
        let now = Date()
        guard end > now, end.timeIntervalSince(now) <= 3601 else { call.reject("Outside final hour"); return }
        do {
            if !Activity<IftarAttributes>.activities.contains(where: { $0.attributes.end == end }) {
                _ = try Activity.request(attributes: IftarAttributes(start: now, end: end, label: call.getString("label") ?? "Iftar"),
                    content: ActivityContent(state: IftarAttributes.ContentState(), staleDate: end), pushType: nil)
            }
            call.resolve()
        } catch { call.reject(error.localizedDescription) }
    }
}
