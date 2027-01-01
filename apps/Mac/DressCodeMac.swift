import AppKit
import SwiftUI
import WebKit

/// Claude and ChatGPT in a window of their own, dressed. No address bar, no tabs, no buttons of ours: only the page, all the way up, and a bow tie at the side.
@main
enum Start {
    @MainActor static func main() {
        let app = NSApplication.shared, desk = Desk()
        app.delegate = desk
        app.setActivationPolicy(.regular)
        withExtendedLifetime(desk) { app.run() }
    }
}

enum Place: String, CaseIterable {
    case claude, chatgpt, gemini
    var name: String { switch self { case .claude: "Claude"; case .chatgpt: "ChatGPT"; case .gemini: "Gemini" } }
    var home: URL { URL(string: [.claude: "https://claude.ai/new", .chatgpt: "https://chatgpt.com/", .gemini: "https://gemini.google.com/app"][self]!)! }
    static let ours = ["claude.ai", "claude.com", "anthropic.com", "chatgpt.com", "openai.com", "gemini.google.com", "appleid.apple.com", "login.live.com", "login.microsoftonline.com"]
}

/// What is on, and where you are.
@MainActor
final class Closet: ObservableObject {
    let looks = Look.all
    @Published private(set) var on = Note.look
    @Published var place = Place(rawValue: UserDefaults.standard.string(forKey: "place") ?? "") ?? .claude { didSet { UserDefaults.standard.set(place.rawValue, forKey: "place") } }
    @Published var moves = !Note.still { didSet { Note.still = !moves; changed() } }
    @Published var size = UserDefaults.standard.object(forKey: "size") as? Double ?? 1 { didSet { UserDefaults.standard.set(size, forKey: "size"); sized() } }
    var changed: () -> Void = {}, sized: () -> Void = {}
    var look: Look { looks.first { $0.id == on } ?? looks[0] }

    func wear(_ look: Look) { Note.look = look.id; on = look.id; changed() }
    func next(_ step: Int) { let i = looks.firstIndex { $0.id == on } ?? 0; wear(looks[(i + step + looks.count) % looks.count]) }

    private static func read(_ name: String) -> String? {
        return Bundle.main.url(forResource: name, withExtension: nil).flatMap { try? String(contentsOf: $0, encoding: .utf8) }
    }

    func css(for place: Place) -> String {
        let look = look, all = [Place.claude: (look.claude, look.claudeStill), .chatgpt: (look.chatgpt, look.chatgptStill), .gemini: (look.gemini, look.geminiStill)][place]!
        return (all.0 + (moves ? [] : all.1) + ["mac.css"]).compactMap { name in Self.read(name) }.joined(separator: "\n")
    }
}

extension Look {
    func ns(_ name: String) -> NSColor {
        let n = Int((colors[name] ?? "#808080").dropFirst(), radix: 16) ?? 0
        return NSColor(srgbRed: CGFloat(n >> 16 & 255) / 255, green: CGFloat(n >> 8 & 255) / 255, blue: CGFloat(n & 255) / 255, alpha: 1)
    }
    func color(_ name: String) -> Color { Color(nsColor: ns(name)) }
}

// MARK: - The window

@MainActor
final class Desk: NSObject, NSApplicationDelegate, NSWindowDelegate, NSMenuItemValidation {
    let closet = Closet()
    private var window: NSWindow!
    private let stage = NSView(), tie = Tie(), popover = NSPopover()
    private var pages: [Place: WKWebView] = [:], saved: [ObjectIdentifier: URL] = [:], extra: [NSWindow] = []
    private let world = WKContentWorld.world(name: "dress code")
    private var page: WKWebView { pages[closet.place] ?? make(closet.place) }
    private var tieHeight: NSLayoutConstraint!
    private var tries: [Place: Int] = [:], waiting: [Place: Task<Void, Never>] = [:]
    private lazy var trouble = NSHostingView(rootView: Trouble(closet: closet, again: { [weak self] in self?.again() }))

    func applicationDidFinishLaunching(_ note: Notification) {
        NSApp.mainMenu = menus()
        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1180, height: 820), styleMask: [.titled, .closable, .miniaturizable, .resizable, .fullSizeContentView], backing: .buffered, defer: false)
        window.titlebarAppearsTransparent = true
        window.titleVisibility = .hidden
        window.titlebarSeparatorStyle = .none
        window.title = "Dress Code"
        window.tabbingMode = .disallowed
        window.collectionBehavior = [.fullScreenPrimary, .managed]
        window.minSize = NSSize(width: 400, height: 480)
        window.isReleasedWhenClosed = false
        window.delegate = self
        window.contentView = stage
        stage.wantsLayer = true
        tie.translatesAutoresizingMaskIntoConstraints = false
        stage.addSubview(tie)
        tieHeight = tie.centerYAnchor.constraint(equalTo: stage.topAnchor, constant: 300)
        NSLayoutConstraint.activate([tie.trailingAnchor.constraint(equalTo: stage.trailingAnchor), tie.widthAnchor.constraint(equalToConstant: 34), tie.heightAnchor.constraint(equalToConstant: 60), tieHeight])
        trouble.translatesAutoresizingMaskIntoConstraints = false
        trouble.isHidden = true
        stage.addSubview(trouble)
        NSLayoutConstraint.activate([trouble.centerXAnchor.constraint(equalTo: stage.centerXAnchor), trouble.centerYAnchor.constraint(equalTo: stage.centerYAnchor)])
        tie.open = { [weak self] in self?.themes(nil) }
        tie.moved = { [weak self] y in self?.hang(at: y) }
        popover.behavior = .transient
        popover.contentViewController = NSHostingController(rootView: Rail(closet: closet, go: { [weak self] in self?.go($0) }))
        closet.changed = { [weak self] in self?.wear() }
        closet.sized = { [weak self] in self?.pages.values.forEach { $0.pageZoom = self?.closet.size ?? 1 } }
        window.center()
        window.setFrameAutosaveName("room")
        show()
        wear()
        window.makeKeyAndOrderFront(nil)
        NSApp.activate()
        hang(at: UserDefaults.standard.object(forKey: "tie") as? Double ?? 0.42, fraction: true)
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ app: NSApplication) -> Bool { false }
    func applicationShouldHandleReopen(_ app: NSApplication, hasVisibleWindows: Bool) -> Bool { if !hasVisibleWindows { window.makeKeyAndOrderFront(nil) }; return true }
    func windowDidResize(_ note: Notification) { if note.object as? NSWindow === window { hang(at: UserDefaults.standard.object(forKey: "tie") as? Double ?? 0.42, fraction: true) } }
    func windowDidEnterFullScreen(_ note: Notification) { brow(0) }
    func windowWillExitFullScreen(_ note: Notification) { brow(32) }
    private func brow(_ tall: Int) { for page in pages.values { page.tell("document.documentElement.style.setProperty('--dc-brow', '\(tall)px')", in: world) } }

    private func hang(at y: Double, fraction: Bool = false) {
        let tall = Double(stage.bounds.height), spot = min(max(fraction ? y * tall : y, 80), tall - 80)
        tieHeight.constant = spot
        if !fraction, tall > 0 { UserDefaults.standard.set(spot / tall, forKey: "tie") }
    }

    // MARK: Pages

    private func make(_ place: Place) -> WKWebView {
        let setup = WKWebViewConfiguration()
        setup.mediaTypesRequiringUserActionForPlayback = []
        setup.preferences.isElementFullscreenEnabled = true
        dress(setup.userContentController, for: place)
        let page = WKWebView(frame: stage.bounds, configuration: setup)
        page.navigationDelegate = self
        page.uiDelegate = self
        page.allowsBackForwardNavigationGestures = true
        page.underPageBackgroundColor = closet.look.ns("page")
        page.pageZoom = closet.size
        page.autoresizingMask = [.width, .height]
        page.alphaValue = 0
        pages[place] = page
        page.load(URLRequest(url: place.home))
        watch(place)
        return page
    }

    /// A page comes in when it is there and dressed, not before: first the color of the theme, then everything at once.
    /// Now and then a site answers with nothing at all. Then it is asked again, and only after three times do you hear about it.
    private func watch(_ place: Place) {
        waiting[place]?.cancel()
        waiting[place] = Task { @MainActor [weak self] in
            for beat in 1...150 {
                try? await Task.sleep(for: .milliseconds(100))
                guard !Task.isCancelled, let self, let page = self.pages[place] else { return }
                let there = await page.ask("return document.body && document.body.children.length > 2 && document.adoptedStyleSheets.length > 0 && document.readyState !== 'loading'", in: self.world) as? Bool
                if there == true {
                    self.tries[place] = 0
                    if place == self.closet.place { self.trouble.isHidden = true }
                    self.bring(page)
                    return
                }
                if beat > 25, !page.isLoading { break }
            }
            guard !Task.isCancelled, let self else { return }
            self.tries[place, default: 0] += 1
            if self.tries[place]! < 3 { self.pages[place]?.load(URLRequest(url: place.home)); self.watch(place) } else if place == self.closet.place { self.trouble.isHidden = false }
        }
    }

    private func bring(_ page: WKWebView) { NSAnimationContext.runAnimationGroup { $0.duration = 0.35; page.animator().alphaValue = 1 } }

    private func dress(_ all: WKUserContentController, for place: Place) {
        guard let file = Bundle.main.url(forResource: "stage-mac", withExtension: "js"), let script = try? String(contentsOf: file, encoding: .utf8),
              let quoted = (try? JSONEncoder().encode(closet.css(for: place))).flatMap({ String(data: $0, encoding: .utf8) }) else { return }
        all.removeAllUserScripts()
        all.addUserScript(WKUserScript(source: script.replacingOccurrences(of: "DRESS", with: quoted), injectionTime: .atDocumentStart, forMainFrameOnly: true, in: world))
    }

    private func show() {
        let page = page
        page.frame = stage.bounds
        stage.addSubview(page, positioned: .below, relativeTo: tie)
        for (place, other) in pages { other.isHidden = place != closet.place }
        trouble.isHidden = tries[closet.place, default: 0] < 3
        window.makeFirstResponder(page)
    }

    func go(_ place: Place) { closet.place = place; show(); popover.performClose(nil) }

    private func wear() {
        let look = closet.look
        window.appearance = NSAppearance(named: look.dark ? .darkAqua : .aqua)
        window.backgroundColor = look.ns("page")
        stage.layer?.backgroundColor = look.ns("page").cgColor
        tie.color = look.ns("head")
        for (place, page) in pages {
            page.underPageBackgroundColor = look.ns("page")
            dress(page.configuration.userContentController, for: place)
            page.give(["css": closet.css(for: place)], to: "window.dressCode?.wear(css)", in: world)
        }
    }

    // MARK: The menu bar

    private func menus() -> NSMenu {
        let bar = NSMenu()
        func menu(_ title: String, _ items: [NSMenuItem]) { let holder = NSMenuItem(), menu = NSMenu(title: title); items.forEach { menu.addItem($0) }; holder.submenu = menu; bar.addItem(holder) }
        func item(_ title: String, _ action: Selector?, _ key: String = "", _ with: NSEvent.ModifierFlags = .command, to target: AnyObject? = nil) -> NSMenuItem { let i = NSMenuItem(title: title, action: action, keyEquivalent: key); i.keyEquivalentModifierMask = with; i.target = target; return i }
        let app = NSApplication.self
        menu("Dress Code", [item("About Dress Code", #selector(about), to: self), .separator(), item("Hide Dress Code", #selector(app.hide(_:)), "h"), item("Hide Others", #selector(app.hideOtherApplications(_:)), "h", [.command, .option]), item("Show All", #selector(app.unhideAllApplications(_:))), .separator(), item("Quit Dress Code", #selector(app.terminate(_:)), "q")])
        menu("File", [item("New Chat", #selector(fresh), "n", to: self), .separator(), item("Claude", #selector(toClaude), "1", to: self), item("ChatGPT", #selector(toChatGPT), "2", to: self), item("Gemini", #selector(toGemini), "3", to: self), .separator(), item("Close Window", #selector(NSWindow.performClose(_:)), "w"), .separator(), item("Print…", #selector(paper), "p", to: self)])
        menu("Edit", [item("Undo", Selector(("undo:")), "z"), item("Redo", Selector(("redo:")), "z", [.command, .shift]), .separator(), item("Cut", #selector(NSText.cut(_:)), "x"), item("Copy", #selector(NSText.copy(_:)), "c"), item("Paste", #selector(NSText.paste(_:)), "v"), item("Paste and Match Style", #selector(NSTextView.pasteAsPlainText(_:)), "v", [.command, .option, .shift]), item("Select All", #selector(NSText.selectAll(_:)), "a")])
        menu("View", [item("Reload", #selector(again), "r", to: self), item("Back", #selector(back), "[", to: self), item("Forward", #selector(onward), "]", to: self), .separator(), item("Bigger Words", #selector(bigger), "+", to: self), item("Smaller Words", #selector(smaller), "-", to: self), item("Normal Words", #selector(normal), "0", to: self), .separator(), item("Enter Full Screen", #selector(NSWindow.toggleFullScreen(_:)), "f", [.command, .control])])
        let list = closet.looks.map { look -> NSMenuItem in let i = item(look.name, #selector(pick(_:)), to: self); i.representedObject = look.id; return i }
        menu("Theme", [item("All Themes…", #selector(themes(_:)), "t", to: self), item("Next Theme", #selector(after), "]", [.command, .shift], to: self), item("Previous Theme", #selector(before), "[", [.command, .shift], to: self), .separator(), item("Animations", #selector(move), to: self), .separator()] + list)
        menu("Window", [item("Minimize", #selector(NSWindow.performMiniaturize(_:)), "m"), item("Zoom", #selector(NSWindow.performZoom(_:))), .separator(), item("Dress Code", #selector(front), "0", [.command, .option], to: self)])
        return bar
    }

    func validateMenuItem(_ item: NSMenuItem) -> Bool {
        switch item.action {
        case #selector(pick(_:)): item.state = item.representedObject as? String == closet.on ? .on : .off
        case #selector(move): item.state = closet.moves ? .on : .off
        case #selector(toClaude): item.state = closet.place == .claude ? .on : .off
        case #selector(toChatGPT): item.state = closet.place == .chatgpt ? .on : .off
        case #selector(toGemini): item.state = closet.place == .gemini ? .on : .off
        case #selector(back): return page.canGoBack
        case #selector(onward): return page.canGoForward
        default: break
        }
        return true
    }

    @objc private func about() {
        NSApp.orderFrontStandardAboutPanel(options: [.credits: NSAttributedString(string: "Outfits for your AI. Free and open source.\nAn independent project, not made or endorsed by Anthropic, OpenAI or Google.\ngithub.com/EmilioHurtado/dress-code", attributes: [.font: NSFont.systemFont(ofSize: 11), .foregroundColor: NSColor.secondaryLabelColor])])
        NSApp.activate()
    }
    @objc private func fresh() { page.load(URLRequest(url: closet.place.home)) }
    private func retry() { tries[closet.place] = 0; trouble.isHidden = true; fresh(); watch(closet.place) }
    @objc private func toClaude() { go(.claude) }
    @objc private func toChatGPT() { go(.chatgpt) }
    @objc private func toGemini() { go(.gemini) }
    @objc private func again() { if page.url == nil || page.alphaValue == 0 { retry() } else { page.reload() } }
    @objc private func back() { page.goBack() }
    @objc private func onward() { page.goForward() }
    @objc private func bigger() { closet.size = min(2, closet.size + 0.1) }
    @objc private func smaller() { closet.size = max(0.7, closet.size - 0.1) }
    @objc private func normal() { closet.size = 1 }
    @objc private func after() { closet.next(1) }
    @objc private func before() { closet.next(-1) }
    @objc private func move() { closet.moves.toggle() }
    @objc private func front() { window.makeKeyAndOrderFront(nil) }
    @objc private func pick(_ item: NSMenuItem) { if let look = closet.looks.first(where: { $0.id == item.representedObject as? String }) { closet.wear(look) } }
    @objc private func paper() { let print = page.printOperation(with: .shared); print.view?.frame = page.bounds; print.runModal(for: window, delegate: nil, didRun: nil, contextInfo: nil) }
    @objc private func themes(_ sender: Any?) { popover.isShown ? popover.performClose(nil) : popover.show(relativeTo: tie.bounds.insetBy(dx: 8, dy: 12), of: tie, preferredEdge: .minX) }
}

/// What stands there when there is no connection.
struct Trouble: View {
    @ObservedObject var closet: Closet
    let again: () -> Void
    var body: some View {
        VStack(spacing: 16) {
            Text("\(closet.place.name) didn’t load. Check your connection, then try again.").font(.custom("Charter", size: 19)).multilineTextAlignment(.center).foregroundStyle(closet.look.color("a"))
            Button("Try Again", action: again).buttonStyle(.plain).font(.custom("Charter", size: 19).weight(.bold)).foregroundStyle(closet.look.color("head")).keyboardShortcut(.defaultAction)
        }.frame(width: 300)
    }
}

// MARK: - Being a good browser

extension Desk: WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
    private func isOurs(_ url: URL) -> Bool { guard let host = url.host?.lowercased() else { return true }; return Place.ours.contains { host == $0 || host.hasSuffix("." + $0) } }
    private func isGoogle(_ url: URL) -> Bool { url.host?.lowercased() == "accounts.google.com" }

    private func say(_ title: String, _ text: String) { let note = NSAlert(); note.messageText = title; note.informativeText = text; note.beginSheetModal(for: window) { _ in } }
    private func explain() { if closet.place == .gemini { say("Gemini without your history", "Google doesn’t allow signing in inside other apps, so here Gemini doesn’t know who you are. It answers all the same. For your own chats, use the Dress Code extension in your browser."); return }; say("Use your email here", "Google doesn’t allow its sign-in button inside other apps. Type the same address into the email box instead, and \(closet.place.name) sends you a code.") }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
        guard let url = action.request.url else { return .cancel }
        if action.shouldPerformDownload { return .download }
        guard action.targetFrame?.isMainFrame ?? true else { return .allow }
        if isGoogle(url) { explain(); return .cancel }
        if let scheme = url.scheme, !["http", "https", "about", "blob", "data"].contains(scheme) { if action.navigationType == .linkActivated { NSWorkspace.shared.open(url) }; return .cancel }
        if action.navigationType == .linkActivated, !isOurs(url) { NSWorkspace.shared.open(url); return .cancel }
        return .allow
    }

    func webView(_ webView: WKWebView, decidePolicyFor response: WKNavigationResponse) async -> WKNavigationResponsePolicy {
        let file = (response.response as? HTTPURLResponse)?.value(forHTTPHeaderField: "Content-Disposition")?.lowercased().hasPrefix("attachment") ?? false
        return file || !response.canShowMIMEType ? .download : .allow
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.reload() }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        let code = (error as NSError).code
        guard webView === pages[closet.place], webView.alphaValue == 0, code != NSURLErrorCancelled, code != 102 else { return } // 102: opened somewhere else
        waiting[closet.place]?.cancel()
        tries[closet.place] = 3
        trouble.isHidden = false
    }

    func webView(_ webView: WKWebView, createWebViewWith setup: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        guard let url = action.request.url else { return nil }
        if isGoogle(url) { explain(); return nil }
        if url.absoluteString != "about:blank", !url.absoluteString.isEmpty, !isOurs(url) { NSWorkspace.shared.open(url); return nil }
        // a window the page opens by itself, to sign in for example
        let page = WKWebView(frame: NSRect(x: 0, y: 0, width: 520, height: 680), configuration: setup)
        page.navigationDelegate = self
        page.uiDelegate = self
        let small = NSWindow(contentRect: page.frame, styleMask: [.titled, .closable, .resizable], backing: .buffered, defer: false)
        small.isReleasedWhenClosed = false
        small.contentView = page
        small.title = closet.place.name
        small.center()
        small.makeKeyAndOrderFront(nil)
        extra.append(small)
        return page
    }

    func webViewDidClose(_ webView: WKWebView) { extra.removeAll { if $0.contentView === webView { $0.close(); return true }; return false } }

    func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters, initiatedByFrame frame: WKFrameInfo) async -> [URL]? {
        let panel = NSOpenPanel()
        panel.allowsMultipleSelection = parameters.allowsMultipleSelection
        panel.canChooseDirectories = parameters.allowsDirectories
        return await panel.beginSheetModal(for: window) == .OK ? panel.urls : nil
    }

    func webView(_ webView: WKWebView, decideMediaCapturePermissionsFor origin: WKSecurityOrigin, initiatedBy frame: WKFrameInfo, type: WKMediaCaptureType) async -> WKPermissionDecision { URL(string: "https://\(origin.host)").map(isOurs) == true ? .grant : .deny }

    private func ask(_ text: String, field: String? = nil, cancel: Bool) async -> String? {
        let note = NSAlert(); note.messageText = text; note.addButton(withTitle: "OK"); if cancel { note.addButton(withTitle: "Cancel") }
        let box = field.map { value -> NSTextField in let f = NSTextField(frame: NSRect(x: 0, y: 0, width: 260, height: 24)); f.stringValue = value; note.accessoryView = f; return f }
        return await note.beginSheetModal(for: window) == .alertFirstButtonReturn ? box?.stringValue ?? "" : nil
    }
    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo) async { _ = await ask(message, cancel: false) }
    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo) async -> Bool { await ask(message, cancel: true) != nil }
    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?, initiatedByFrame frame: WKFrameInfo) async -> String? { await ask(prompt, field: defaultText ?? "", cancel: true) }

    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) { download.delegate = self }
    func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) { download.delegate = self }
    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename name: String) async -> URL? {
        guard let folder = FileManager.default.urls(for: .downloadsDirectory, in: .userDomainMask).first else { return nil }
        let stem = (name as NSString).deletingPathExtension, tail = (name as NSString).pathExtension
        var file = folder.appendingPathComponent(name), n = 2
        while FileManager.default.fileExists(atPath: file.path) { file = folder.appendingPathComponent("\(stem) \(n)" + (tail.isEmpty ? "" : ".\(tail)")); n += 1 }
        saved[ObjectIdentifier(download)] = file
        return file
    }
    func downloadDidFinish(_ download: WKDownload) { if let file = saved.removeValue(forKey: ObjectIdentifier(download)) { NSWorkspace.shared.activateFileViewerSelecting([file]) } }
    func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) { say("That file didn’t download", error.localizedDescription) }
}


/// Talks to the page in WebKit's own words. Swift's shorter ones sit in a library that came with macOS 26, and an app that uses them won't open on anything older.
extension WKWebView {
    func tell(_ code: String, in world: WKContentWorld) { __evaluateJavaScript(code, inFrame: nil, in: world, completionHandler: nil) }
    func give(_ words: [String: Any], to code: String, in world: WKContentWorld) { __callAsyncJavaScript(code, arguments: words, inFrame: nil, in: world, completionHandler: nil) }
    func ask(_ code: String, in world: WKContentWorld) async -> Any? {
        await withCheckedContinuation { back in __callAsyncJavaScript(code, arguments: nil, inFrame: nil, in: world) { answer, _ in back.resume(returning: answer) } }
    }
}
