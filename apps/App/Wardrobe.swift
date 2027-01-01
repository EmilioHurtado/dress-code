import SafariServices
import SwiftUI

/// The two places that can be dressed.
enum Site: String, CaseIterable {
    case claude, chatgpt

    var name: String { self == .claude ? "Claude" : "ChatGPT" }
    var address: String { self == .claude ? "claude.ai/new" : "chatgpt.com/" }
    var home: URL { URL(string: "https://\(address)")! }
    /// Pages that stay in the app: the site itself, and the ones it sends you through to sign in.
    static let ours = ["claude.ai", "claude.com", "anthropic.com", "chatgpt.com", "openai.com", "appleid.apple.com", "login.live.com", "login.microsoftonline.com"]
}

/// What is on, where you are, and whether Safari wears it too.
@MainActor
final class Wardrobe: ObservableObject {
    static let addOn = "com.emiliohurtado.dresscodeforsafari.extension"
    let looks = Look.all
    @Published private(set) var on = Note.look
    @Published private(set) var ready = false
    /// Where you are: on the page, or among the pictures. The app opens where you left it.
    @Published private(set) var inside = UserDefaults.standard.bool(forKey: "inside") { didSet { UserDefaults.standard.set(inside, forKey: "inside") } }
    @Published var site = Site(rawValue: UserDefaults.standard.string(forKey: "site") ?? "") ?? .claude { didSet { UserDefaults.standard.set(site.rawValue, forKey: "site") } }
    @Published var moves = !Note.still { didSet { Note.still = !moves; room.again() } }
    /// How big the words are. 1 is the page's own size.
    @Published var size = UserDefaults.standard.object(forKey: "size") as? Double ?? 1 { didSet { UserDefaults.standard.set(size, forKey: "size"); room.resize() } }
    /// The bow tie at the side: always there, only on a new page, or not at all.
    @Published var tie = UserDefaults.standard.integer(forKey: "bow") { didSet { UserDefaults.standard.set(tie, forKey: "bow"); room.place() } }
    /// Tell you when an answer is ready, if you have left.
    @Published var rings = UserDefaults.standard.object(forKey: "rings") as? Bool ?? true { didSet { UserDefaults.standard.set(rings, forKey: "rings"); if rings { Bell.ask() } } }
    var look: Look { looks.first { $0.id == on } ?? looks[0] }
    /// The page itself. It stays awake while you look at pictures, so going back is instant.
    lazy var room = Room(self)
    @Published var icon = UIApplication.shared.alternateIconName

    /// From iOS 26.2 an app can ask Safari about its add-on, and open the right page in Settings. Before that it can do neither, so the add-on leaves a note when it runs.
    static let asks: Bool = { if #available(iOS 26.2, *) { true } else { false } }()

    /// Asks Safari if the add-on is switched on. Runs each time you come back to the app.
    func check() {
        if on != Note.look { on = Note.look }
        guard #available(iOS 26.2, *) else { ready = Note.met; return }
        SFSafariExtensionManager.getStateOfExtension(withIdentifier: Self.addOn) { state, _ in
            let on = state?.isEnabled ?? false
            Task { @MainActor in
                self.ready = on
            }
        }
    }

    func wear(_ look: Look) { Note.look = look.id; on = look.id }

    func enter(_ site: Site) { room.go(site); inside = true }
    func leave() { inside = false }

    /// The whole theme as one piece of styling. The app reads the same files the Safari add-on carries.
    func css(_ look: Look, for site: Site) -> String {
        guard let addOn else { return "" }
        let extra = Note.still ? (site == .claude ? look.claudeStill : look.chatgptStill) : []
        var text = ((site == .claude ? look.claude : look.chatgpt) + extra + ["phone.css"]).compactMap { try? String(contentsOf: addOn.appendingPathComponent($0), encoding: .utf8) }.joined(separator: "\n")
        // the slow version of a film stays home. Until the real one runs, and if it can't, there is a still picture of the same thing
        for name in (look.films ?? []).map(\.off) { if let start = text.range(of: name + ":url("), let end = text.range(of: ")", range: start.upperBound..<text.endIndex) { text.replaceSubrange(start.lowerBound..<end.upperBound, with: name + ":none") } }
        return text + (Bundle.main.url(forResource: "app", withExtension: "css").flatMap { try? String(contentsOf: $0, encoding: .utf8) } ?? "")
    }

    /// The film that goes with the theme, if it has one and things may move.
    func films(_ look: Look, for site: Site) -> [[String: String]] {
        guard site == .claude, moves, let addOn else { return [] }
        return (look.films ?? []).compactMap { film in (try? Data(contentsOf: addOn.appendingPathComponent(film.file))).map { ["data": $0.base64EncodedString(), "when": film.when ?? ""] } }
    }

    private var addOn: URL? {
        guard let plugs = Bundle.main.builtInPlugInsURL else { return nil }
        return try? FileManager.default.contentsOfDirectory(at: plugs, includingPropertiesForKeys: nil).first { $0.pathExtension == "appex" }
    }

    /// Straight to the switch in Settings.
    func turnOn() {
        if #available(iOS 26.2, *) { SFSafariSettings.openExtensionsSettings(forIdentifiers: [Self.addOn]) { _ in } }
        else if let settings = URL(string: UIApplication.openSettingsURLString) { UIApplication.shared.open(settings) }
    }

    /// In Safari, where the theme is, and not in Claude's or ChatGPT's own app if you have those.
    func open(_ site: Site) {
        guard let safari = URL(string: "x-safari-https://\(site.address)") else { return }
        let any = site.home
        UIApplication.shared.open(safari) { worked in if !worked { UIApplication.shared.open(any) } }
    }

    func wear(icon name: String?) {
        UIApplication.shared.setAlternateIconName(name) { _ in Task { @MainActor in self.icon = UIApplication.shared.alternateIconName } }
    }
}
