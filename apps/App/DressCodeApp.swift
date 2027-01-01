import SwiftUI

@main
struct DressCodeApp: App {
    @UIApplicationDelegateAdaptor(Door.self) private var door
    var body: some Scene { WindowGroup { Home() } }
}

extension Notification.Name { static let quick = Notification.Name("quick") }

/// Press and hold the icon: Claude, ChatGPT, or the themes.
final class Door: NSObject, UIApplicationDelegate {
    /// The app stands upright. Only a video that fills the glass may be turned on its side.
    private static var turns = false
    func application(_ application: UIApplication, supportedInterfaceOrientationsFor window: UIWindow?) -> UIInterfaceOrientationMask { Self.turns ? .allButUpsideDown : .portrait }
    static func sideways(_ on: Bool, in scene: UIWindowScene?) {
        guard turns != on else { return }
        turns = on
        for window in scene?.windows ?? [] { window.rootViewController?.setNeedsUpdateOfSupportedInterfaceOrientations() }
        if !on { scene?.requestGeometryUpdate(.iOS(interfaceOrientations: .portrait)) { _ in } }
    }

    func application(_ application: UIApplication, configurationForConnecting session: UISceneSession, options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let scene = UISceneConfiguration(name: nil, sessionRole: session.role)
        scene.delegateClass = Porch.self
        if let item = options.shortcutItem { DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { NotificationCenter.default.post(name: .quick, object: item.type) } }
        return scene
    }
}
final class Porch: NSObject, UIWindowSceneDelegate {
    func windowScene(_ scene: UIWindowScene, performActionFor item: UIApplicationShortcutItem, completionHandler: @escaping (Bool) -> Void) {
        NotificationCenter.default.post(name: .quick, object: item.type); completionHandler(true)
    }
}

/// The page if that is where you were, the pictures if not.
struct Home: View {
    @StateObject private var wardrobe = Wardrobe()
    @Environment(\.scenePhase) private var phase

    var body: some View {
        ZStack {
            if wardrobe.inside { Page(room: wardrobe.room).ignoresSafeArea().preferredColorScheme(wardrobe.look.dark ? .dark : .light).transition(.opacity) } else { FittingRoom(wardrobe: wardrobe).transition(.opacity) }
        }
        .animation(.easeInOut(duration: 0.35), value: wardrobe.inside)
        .onAppear { wardrobe.check() }
        .onChange(of: phase) { if phase == .active { wardrobe.check() } }
        .onReceive(NotificationCenter.default.publisher(for: .quick)) { note in
            guard let to = note.object as? String else { return }
            wardrobe.room.dismiss(animated: false)
            if let site = Site(rawValue: to) { wardrobe.enter(site) } else { wardrobe.leave() }
        }
    }
}

private struct Page: UIViewControllerRepresentable {
    let room: Room
    func makeUIViewController(context: Context) -> Room { room }
    func updateUIViewController(_ room: Room, context: Context) {}
}

extension UIColor {
    convenience init(hex: String) {
        let n = Int(hex.dropFirst(), radix: 16) ?? 0
        self.init(red: CGFloat(n >> 16 & 255) / 255, green: CGFloat(n >> 8 & 255) / 255, blue: CGFloat(n & 255) / 255, alpha: 1)
    }
}

extension Look {
    func ui(_ name: String) -> UIColor { UIColor(hex: colors[name] ?? colors["page"] ?? "#27323a") }
    var door: UIColor { colors["home"] == nil ? ui("page") : ui("home") }
    func color(_ name: String) -> Color { Color(uiColor: ui(name)) }
    /// The color behind the picture. In some themes the home screen has another one than the chat.
    var wall: Color { colors["home"] == nil ? color("page") : color("home") }
    var page: URL? { URL(string: "https://emiliohurtado.github.io/dress-code/wear/\(id)/") }
}

extension Font {
    static func charter(_ size: CGFloat, bold: Bool = false, relativeTo style: TextStyle = .body) -> Font {
        .custom(bold ? "Charter-Bold" : "Charter-Roman", size: size, relativeTo: style)
    }
}
