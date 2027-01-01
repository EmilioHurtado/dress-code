import Foundation

/// One theme, as packed by tools/looks.mjs.
struct Look: Codable, Identifiable, Equatable {
    struct Source: Codable, Equatable { var title, artist, year, link: String? }
    struct Cause: Codable, Equatable { var name, link: String? }

    let id, name, line, by: String
    let dark: Bool
    let colors: [String: String]
    let maker: String?
    let source: [Source]
    let cause: Cause?
    let claude, chatgpt, gemini: [String]
    /// What goes on after those when animations are off.
    let claudeStill, chatgptStill, geminiStill: [String]
    /// The theme's moving pictures as real films, each with the name of the slower one it takes the place of, and when it is on.
    let films: [Film]?

    struct Film: Codable, Hashable { let file, off: String; let when: String? }

    static let all: [Look] = {
        guard let file = Bundle.main.url(forResource: "looks", withExtension: "json"), let data = try? Data(contentsOf: file) else { return [] }
        return (try? JSONDecoder().decode([Look].self, from: data)) ?? []
    }()
}

/// The one note the app and the Safari add-on share: which theme is on. It never leaves the phone.
enum Note {
    #if os(macOS)
    static let store = UserDefaults.standard
    #else
    static let store = UserDefaults(suiteName: "group.com.emiliohurtado.dresscodeforsafari") ?? .standard
    #endif
    static var look: String {
        get { store.string(forKey: "look") ?? "offshore" }
        set { store.set(newValue, forKey: "look") }
    }
    /// The Safari add-on has run at least once.
    static var met: Bool {
        get { store.bool(forKey: "met") }
        set { store.set(newValue, forKey: "met") }
    }
    /// Animations off: every theme holds still.
    static var still: Bool {
        get { store.bool(forKey: "still") }
        set { store.set(newValue, forKey: "still") }
    }
}
