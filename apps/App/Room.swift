import SafariServices
import SwiftUI
import UIKit
import UserNotifications
import WebKit

/// Claude or ChatGPT, edge to edge and dressed, with a bow tie at the side to change what it wears.
final class Room: UIViewController {
    private unowned let wardrobe: Wardrobe
    private var pages: [Site: WKWebView] = [:]
    private var page: WKWebView { pages[wardrobe.site] ?? makePage(wardrobe.site) }
    private let world = WKContentWorld.world(name: "dress code")
    private let above = UIImageView(), below = UIImageView(), tie = Tie()
    private let trouble = Trouble()
    private let stand = UILayoutGuide() // the room a page has: from the clock to the bottom of the glass
    private var tieHeight: NSLayoutConstraint!
    private var saved: [ObjectIdentifier: URL] = [:]
    private var worn = ""
    private var reachesEdge: Set<Site> = [], secondTry: Set<Site> = [], seen: Set<Site> = []
    private let cover = UIImageView(image: UIImage(named: "icon-tie.jpg"))
    private let tick = UIImpactFeedbackGenerator(style: .soft)
    private let bell = Bell()
    private var working: Set<Site> = []
    private var writing = false, fresh = true, tucked = false
    /// Pages that may start behind the clock, and keep what you can press out from under it by themselves.
    private var full: Set<Site> = [.claude]
    private var talls: [Site: NSLayoutConstraint] = [:], lifts: [Site: NSLayoutConstraint] = [:], unders: [Site: CGFloat] = [:], glowTop = NSLayoutConstraint()
    private var lifted: CGFloat = 0, tallest: CGFloat = 0
    private let veil = UIImageView(), glow = Glow()
    private var follow: Task<Void, Never>?, shown: [UIImageView: [UInt8]] = [:]
    private var locks: [NSKeyValueObservation] = []
    private var weave: Weave?, woven = "", settled = false
    private var loupe: Loupe?

    init(_ wardrobe: Wardrobe) { self.wardrobe = wardrobe; super.init(nibName: nil, bundle: nil) }
    required init?(coder: NSCoder) { fatalError() }

    override var preferredStatusBarStyle: UIStatusBarStyle { wardrobe.look.dark ? .lightContent : .darkContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        for strip in [above, below] {
            strip.isUserInteractionEnabled = false
            strip.translatesAutoresizingMaskIntoConstraints = false
            view.addSubview(strip)
            NSLayoutConstraint.activate([strip.leadingAnchor.constraint(equalTo: view.leadingAnchor), strip.trailingAnchor.constraint(equalTo: view.trailingAnchor)])
        }
        tie.translatesAutoresizingMaskIntoConstraints = false
        trouble.translatesAutoresizingMaskIntoConstraints = false
        // while you write, the words go under the clock. This lets them go softly
        veil.translatesAutoresizingMaskIntoConstraints = false
        veil.alpha = 0
        let melt = CAGradientLayer()
        melt.colors = [UIColor.black.cgColor, UIColor.clear.cgColor]
        melt.frame = CGRect(x: 0, y: 0, width: 1200, height: 18)
        veil.layer.mask = melt
        view.addSubview(veil)
        // the keyboard is glass, and lets through about a fifth of what is behind it. So behind it lies the color of the theme, much stronger than it should look
        glow.translatesAutoresizingMaskIntoConstraints = false
        glow.alpha = 0
        glow.isUserInteractionEnabled = false
        glow.layer.cornerRadius = 30
        glow.layer.cornerCurve = .continuous
        glow.clipsToBounds = true
        view.addSubview(glow)
        cover.translatesAutoresizingMaskIntoConstraints = false
        cover.layer.cornerRadius = 15
        cover.clipsToBounds = true
        cover.alpha = 0
        view.addSubview(cover)
        view.addSubview(trouble)
        view.addSubview(tie)
        // The page rides up on the keyboard in one piece. It never changes size, so nothing has to be laid out again while it moves.
        glowTop = glow.topAnchor.constraint(equalTo: view.bottomAnchor)
        view.addLayoutGuide(stand)
        NSLayoutConstraint.activate([stand.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor), stand.bottomAnchor.constraint(equalTo: view.bottomAnchor)])
        tieHeight = tie.centerYAnchor.constraint(equalTo: view.topAnchor, constant: 0)
        NSLayoutConstraint.activate([
            above.topAnchor.constraint(equalTo: view.topAnchor), above.bottomAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            below.bottomAnchor.constraint(equalTo: view.bottomAnchor), below.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor),
            tie.trailingAnchor.constraint(equalTo: view.trailingAnchor), tieHeight,
            tie.widthAnchor.constraint(equalToConstant: 34), tie.heightAnchor.constraint(equalToConstant: 60),
            trouble.centerXAnchor.constraint(equalTo: view.centerXAnchor), trouble.centerYAnchor.constraint(equalTo: view.centerYAnchor),
            trouble.widthAnchor.constraint(equalToConstant: 280),
            veil.topAnchor.constraint(equalTo: above.bottomAnchor), veil.leadingAnchor.constraint(equalTo: view.leadingAnchor), veil.trailingAnchor.constraint(equalTo: view.trailingAnchor), veil.heightAnchor.constraint(equalToConstant: 18),
            glowTop, glow.leadingAnchor.constraint(equalTo: view.leadingAnchor, constant: 5), glow.trailingAnchor.constraint(equalTo: view.trailingAnchor, constant: -5), glow.bottomAnchor.constraint(equalTo: view.bottomAnchor, constant: -7),
            cover.centerXAnchor.constraint(equalTo: view.centerXAnchor), cover.centerYAnchor.constraint(equalTo: view.centerYAnchor),
            cover.widthAnchor.constraint(equalToConstant: 68), cover.heightAnchor.constraint(equalToConstant: 68),
        ])
        tie.addTarget(self, action: #selector(openWardrobe), for: .touchUpInside)
        tie.addGestureRecognizer(UIPanGestureRecognizer(target: self, action: #selector(moveTie)))
        trouble.again = { [weak self] in self?.reload() }
        // The keyboard is either up or down. It never stops halfway with the page hanging above it, so a finger can close it but not drag it.
        let pull = UIPanGestureRecognizer(target: self, action: #selector(pulled))
        pull.cancelsTouchesInView = false
        pull.delegate = self
        view.addGestureRecognizer(pull)
        for name in [UIResponder.keyboardWillShowNotification, UIResponder.keyboardWillChangeFrameNotification, UIResponder.keyboardWillHideNotification, UIResponder.keyboardDidHideNotification] {
            NotificationCenter.default.addObserver(forName: name, object: nil, queue: .main) { [weak self] note in
                let gone = name == UIResponder.keyboardWillHideNotification || name == UIResponder.keyboardDidHideNotification
                let tall = gone ? 0 : (note.userInfo?[UIResponder.keyboardFrameEndUserInfoKey] as? CGRect).map { max(0, UIScreen.main.bounds.maxY - $0.minY) } ?? 0
                let time = note.userInfo?[UIResponder.keyboardAnimationDurationUserInfoKey] as? Double ?? 0.25, curve = note.userInfo?[UIResponder.keyboardAnimationCurveUserInfoKey] as? UInt ?? 7
                MainActor.assumeIsolated { self?.keyboard(tall, over: time, curve) }
            }
        }
        paint(wardrobe.look.door, wardrobe.look.door)
        show(wardrobe.site)
        for name in [UIApplication.didEnterBackgroundNotification, UIApplication.willEnterForegroundNotification] {
            NotificationCenter.default.addObserver(forName: name, object: nil, queue: .main) { [weak self] _ in MainActor.assumeIsolated { self?.left(name == UIApplication.didEnterBackgroundNotification) } }
        }
    }

    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        fit()
        let where_ = UserDefaults.standard.object(forKey: "tie") as? Double ?? 0.42
        tieHeight.constant = view.bounds.height * where_
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        wear()
        if pages[wardrobe.site] == nil || page.superview?.subviews.last(where: { $0 is WKWebView }) !== page { show(wardrobe.site) }
    }

    /// A page that knows about the clock gets all of the glass. Any other one starts below it.
    private func fit() {
        for (site, tall) in talls { let less = full.contains(site) ? 0 : -view.safeAreaInsets.top; if tall.constant != less { tall.constant = less } }
    }
    /// Is there anything to cover behind the clock?
    private func clock() -> CGFloat { full.contains(wardrobe.site) && (lifted == 0 || fresh) ? 0 : 1 }

    // MARK: Pages

    private func show(_ site: Site) {
        if pages[site] == nil { _ = makePage(site) }
        // The other page waits behind this one. Hiding it would put it to sleep, even halfway through loading.
        view.insertSubview(page, belowSubview: above)
        for (s, p) in pages { p.accessibilityElementsHidden = s != site }
        below.isHidden = reachesEdge.contains(site)
        above.alpha = clock()
        trouble.isHidden = true
        settle()
        // A new page stays out of sight until there is something on it
        if seen.contains(site) { cover.alpha = 0; page.alpha = 1; return }
        page.alpha = 0
        cover.alpha = 1
        Task { @MainActor [weak self] in
            try? await Task.sleep(for: .seconds(7))
            self?.reveal(site)
        }
    }

    private func reveal(_ site: Site) {
        guard seen.insert(site).inserted else { return }
        UIView.animate(withDuration: 0.35) { self.pages[site]?.alpha = 1; if site == self.wardrobe.site { self.cover.alpha = 0 } }
    }

    private func makePage(_ site: Site) -> WKWebView {
        let setup = WKWebViewConfiguration()
        setup.allowsInlineMediaPlayback = true
        setup.preferences.isElementFullscreenEnabled = true
        setup.mediaTypesRequiringUserActionForPlayback = []
        setup.userContentController.add(Ear(self, site), contentWorld: world, name: "stage")
        let page = Glass(frame: view.bounds, configuration: setup)
        page.navigationDelegate = self
        page.uiDelegate = self
        page.allowsLinkPreview = false
        page.scrollView.bounces = false
        page.scrollView.showsHorizontalScrollIndicator = false
        page.scrollView.showsVerticalScrollIndicator = false
        page.hideKeyboardBar()
        // The page is nailed to the glass. What scrolls is the chat inside it. Only a page that really is longer than the glass, like a sign-in page, goes up and down,
        // and never further than its own end: the iPhone adds room for the keyboard, and we have already made that room.
        let hold: (UIScrollView) -> Void = { scroll in
            if scroll.contentInset != .zero { scroll.contentInset = .zero }
            let over = scroll.contentSize.height - scroll.bounds.height, end = over > 4 ? over + min(scroll.adjustedContentInset.bottom, 34) : 0
            if scroll.isScrollEnabled != (end > 0) { scroll.isScrollEnabled = end > 0 }
            let spot = CGPoint(x: 0, y: min(max(scroll.contentOffset.y, 0), end))
            if scroll.contentOffset != spot { scroll.contentOffset = spot }
        }
        locks.append(page.scrollView.observe(\.contentOffset) { scroll, _ in MainActor.assumeIsolated { hold(scroll) } })
        locks.append(page.scrollView.observe(\.contentInset) { scroll, _ in MainActor.assumeIsolated { hold(scroll) } })
        locks.append(page.scrollView.observe(\.contentSize) { scroll, _ in MainActor.assumeIsolated { hold(scroll) } })
        page.isOpaque = false
        page.translatesAutoresizingMaskIntoConstraints = false
        view.insertSubview(page, at: 0)
        pages[site] = page
        let lift = page.bottomAnchor.constraint(equalTo: view.bottomAnchor)
        lifts[site] = lift
        let tall = page.heightAnchor.constraint(equalTo: view.heightAnchor)
        talls[site] = tall
        page.full = full.contains(site)
        NSLayoutConstraint.activate([
            tall, lift,
            page.leadingAnchor.constraint(equalTo: view.leadingAnchor), page.trailingAnchor.constraint(equalTo: view.trailingAnchor),
        ])
        dress(page, for: site)
        page.load(URLRequest(url: site.home))
        return page
    }


    /// Some pages make themselves shorter when the keyboard comes up. Ours rides up instead, so as far as the page knows, nothing happened.
    private static let calm = """
    (() => { const V = window.VisualViewport?.prototype; if (!V) return;
      const all = () => document.documentElement?.clientHeight || innerHeight, was = Object.getOwnPropertyDescriptor(V, 'height');
      if (was?.get) Object.defineProperty(V, 'height', { ...was, get() { return Math.max(was.get.call(this), all()); } });
      const top = Object.getOwnPropertyDescriptor(V, 'offsetTop'); if (top?.get) Object.defineProperty(V, 'offsetTop', { ...top, get() { return 0; } });
    })()
    """

    /// Puts the current look on a page: now, and again each time it loads.
    private func dress(_ page: WKWebView, for site: Site) {
        let look = wardrobe.look, css = wardrobe.css(look, for: site)
        page.backgroundColor = look.door
        page.scrollView.backgroundColor = look.door
        page.underPageBackgroundColor = look.ui("page")
        page.overrideUserInterfaceStyle = look.dark ? .dark : .light
        guard let file = Bundle.main.url(forResource: "stage", withExtension: "js"), let script = try? String(contentsOf: file, encoding: .utf8),
              let quoted = try? String(data: JSONEncoder().encode(css), encoding: .utf8) else { return }
        let all = page.configuration.userContentController
        all.removeAllUserScripts()
        all.addUserScript(WKUserScript(source: Self.calm, injectionTime: .atDocumentStart, forMainFrameOnly: true, in: .page))
        all.addUserScript(WKUserScript(source: script.replacingOccurrences(of: "GLASS_SIZE", with: "\(wardrobe.size)").replacingOccurrences(of: "DRESS", with: quoted), injectionTime: .atDocumentStart, forMainFrameOnly: true, in: world))
        page.give(["css": css], to: "window.dressCode?.wear(css)", in: world)
        if seen.contains(site) { roll(site) }
    }

    /// Hands the page the theme's film, or takes it away.
    private func roll(_ site: Site) {
        pages[site]?.give(["films": wardrobe.films(wardrobe.look, for: site)], to: "return window.dressCode?.film(films)", in: world)
    }

    func reload() {
        trouble.isHidden = true
        if page.url == nil { page.load(URLRequest(url: wardrobe.site.home)) } else { page.reload() }
    }

    // MARK: The bow tie

    @objc func openWardrobe() {
        guard presentedViewController == nil else { return }
        view.endEditing(true)
        let sheet = UIHostingController(rootView: More(wardrobe: wardrobe, room: self, pick: { [weak self] in self?.wardrobe.wear($0); self?.wear() }))
        sheet.sheetPresentationController?.detents = [.medium(), .large()]
        sheet.sheetPresentationController?.prefersGrabberVisible = true
        sheet.sheetPresentationController?.prefersScrollingExpandsWhenScrolledToEdge = true
        present(sheet, animated: true)
    }

    @objc private func moveTie(_ pan: UIPanGestureRecognizer) {
        let safe = view.bounds.inset(by: view.safeAreaInsets).insetBy(dx: 0, dy: 60)
        let y = min(max(tieHeight.constant + pan.translation(in: view).y, safe.minY), safe.maxY)
        pan.setTranslation(.zero, in: view)
        tieHeight.constant = y
        UserDefaults.standard.set(Double(y / view.bounds.height), forKey: "tie")
    }

    /// The bow tie stays where you chose: always in its place, only on a new page, or away. A swipe from that edge opens the themes either way.
    func place() {
        let away = wardrobe.tie == 2 || loupe != nil || (wardrobe.tie == 1 && (writing || !fresh))
        guard away != tucked else { return }
        tucked = away
        tie.isUserInteractionEnabled = !away
        tie.isAccessibilityElement = !away
        UIView.animate(withDuration: 0.4, delay: 0, usingSpringWithDamping: 0.85, initialSpringVelocity: 0) { self.tie.transform = away ? CGAffineTransform(translationX: 40, y: 0) : .identity }
    }

    /// The keyboard is this tall now. The page rides up on it in one piece, and knows how far it has gone, so you can still scroll to the very top of a chat while you write.
    private func keyboard(_ tall: CGFloat, over time: Double = 0.25, _ curve: UInt = 7) {
        let site = wardrobe.site, up = tall > 120 ? max(0, tall - (unders[site] ?? 0)) : 0
        page.leaveKeyboardAlone()
        if tall == tallest, up == lifted { return }
        tallest = tall
        writing = tall > 120
        lifted = up
        place()
        for (each, lift) in lifts { lift.constant = each == site ? -up : 0 }
        glowTop.constant = writing ? 5 - tall : 5
        UIView.animate(withDuration: max(time, 0.01), delay: 0, options: [UIView.AnimationOptions(rawValue: curve << 16), .beginFromCurrentState, .allowUserInteraction]) {
            self.view.layoutIfNeeded()
            self.veil.alpha = up > 0 && !self.fresh ? 1 : 0
            self.above.alpha = self.clock()
            self.glow.alpha = self.writing ? 1 : 0
        }
        page.tell("window.dressCode?.lift(\(Int(up / wardrobe.size)))", in: world)
        // the small looks at the page wait until the keyboard has arrived
        watch(after: 0.6)
    }

    /// Pull down onto the keyboard, or flick the writing line down, and the keyboard goes.
    @objc private func pulled(_ pan: UIPanGestureRecognizer) {
        guard writing, pan.state == .changed else { return }
        let at = pan.location(in: view).y, moved = pan.translation(in: view), edge = view.bounds.height - tallest
        guard moved.y > 24, moved.y > abs(moved.x) * 1.4, at - moved.y < edge else { return }
        let fromLine = at - moved.y > edge - 120 && pan.velocity(in: view).y > 250
        if at > edge + 6 || fromLine { page.endEditing(true) }
    }

    /// Bigger words: the page is laid out for a narrower phone and then fills this one, so everything on it still fits the glass.
    func resize() {
        for (site, page) in pages {
            page.tell("window.dressCode?.size(\(wardrobe.size))", in: world)
            (page as? Glass)?.big = reachesEdge.contains(site) ? wardrobe.size : 1
            dress(page, for: site)
        }
        settle()
    }

    /// The same theme again, moving or holding still.
    func again() { worn = ""; wear() }

    private func wear() {
        guard worn != wardrobe.on else { return }
        worn = wardrobe.on
        for (site, page) in pages { dress(page, for: site) }
        settle()
    }

    func go(_ site: Site) {
        wardrobe.site = site
        if isViewLoaded, view.window != nil { show(site) }
    }

    /// Back to the big pictures.
    func leave() { dismiss(animated: true) { self.wardrobe.leave() } }

    /// The first time, a word about what the bow tie is for.
    private func pointOut() {
        let word = UILabel(), look = wardrobe.look
        word.text = "Change the theme here,\nor swipe in from this edge"
        word.numberOfLines = 2
        word.textAlignment = .center
        word.font = UIFont(name: "Charter-Bold", size: 16)
        word.textColor = look.ui("page")
        word.backgroundColor = look.ui("q")
        word.layer.cornerRadius = 9
        word.clipsToBounds = true
        word.alpha = 0
        word.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(word)
        NSLayoutConstraint.activate([word.trailingAnchor.constraint(equalTo: tie.leadingAnchor, constant: -4), word.centerYAnchor.constraint(equalTo: tie.centerYAnchor), word.heightAnchor.constraint(equalToConstant: 58), word.widthAnchor.constraint(equalToConstant: 216)])
        UIView.animate(withDuration: 0.4, delay: 1.2) { word.alpha = 1 }
        UIView.animate(withDuration: 0.5, delay: 7, options: .allowUserInteraction) { word.alpha = 0 } completion: { _ in word.removeFromSuperview() }
    }

    // MARK: The strips behind the clock and under the page

    /// You opened a picture. The iPhone is far better at looking at one than a page is, so it takes over from here.
    fileprivate func opened(_ note: [String: Any], from site: Site) {
        guard site == wardrobe.site, let key = note["key"] as? String, let spot = note["spot"] as? [Double], spot.count == 6 else { return }
        let s = wardrobe.size, name = note["name"] as? String ?? "", size = CGSize(width: spot[2] * s, height: spot[3] * s)
        let area = CGRect(x: 0, y: page.frame.minY + spot[4] * s, width: view.bounds.width, height: (spot[5] - spot[4]) * s)
        let holes = (note["holes"] as? [[Double]] ?? []).filter { $0.count == 4 }.map { CGRect(x: $0[0] * s, y: page.frame.minY + $0[1] * s, width: $0[2] * s, height: $0[3] * s) }
        if let loupe, loupe.key == key { loupe.show(UIImage(), key: key, name: name, size: size, in: area, holes: holes); return }
        guard let text = note["data"] as? String else { return }
        Task { @MainActor [weak self] in
            let image = await Task.detached(priority: .userInitiated) { Data(base64Encoded: text).flatMap { UIImage(data: $0) }?.preparingForDisplay() }.value
            guard let self, let image, site == self.wardrobe.site else { return }
            let fresh = self.loupe == nil, loupe = self.loupe ?? Loupe()
            loupe.show(image, key: key, name: name, size: size, in: area, holes: holes)
            guard fresh else { self.tellPage("window.dressCode?.held(true)"); return }
            loupe.close = { [weak self] in self?.tellPage("window.dressCode?.held(false)") }
            loupe.alpha = 0
            self.loupe = loupe
            self.view.insertSubview(loupe, belowSubview: self.trouble)
            self.place()
            UIView.animate(withDuration: 0.12) { loupe.alpha = 1 } completion: { _ in self.tellPage("window.dressCode?.held(true)") }
        }
    }

    /// You left, or you came back. If an answer was on its way, listen for it.
    private func left(_ gone: Bool) {
        guard gone, wardrobe.rings, let site = ([wardrobe.site] + Site.allCases).first(where: { working.contains($0) }), let page = pages[site] else { bell.hush(); return }
        bell.wait(for: site.name) { [world] in (await page.ask("return await window.dressCode?.done()", in: world)) as? Bool ?? false }
    }

    private func tellPage(_ line: String) { page.tell(line, in: world) }

    private func putAway() {
        guard let old = loupe else { return }
        loupe = nil
        place()
        UIView.animate(withDuration: 0.15, delay: 0, options: .beginFromCurrentState) { old.alpha = 0 } completion: { _ in old.removeFromSuperview() }
    }

    /// The page tells us where it is: home, chat or busy, and whether it already reaches the bottom edge by itself.
    fileprivate func heard(_ text: String, from site: Site) {
        if text == "sent" { tick.impactOccurred(); return }
        if text == "drawer" { tick.impactOccurred(); return }
        if text == "wardrobe" { if site == wardrobe.site { tick.impactOccurred(); openWardrobe() }; return }
        if text.hasPrefix("focus ") {
            // what may stay under the keyboard: the strip beside the home bar, or all that is free under a box near the top
            let under = max(8, (Double(text.dropFirst(6)) ?? 0) * wardrobe.size - 24)
            guard abs((unders[site] ?? 0) - under) > 1 else { return }
            unders[site] = under
            if writing, site == wardrobe.site { keyboard(tallest) }
            return
        }
        // A page that stays empty gets one more try by itself.
        if text == "empty" {
            if secondTry.insert(site).inserted { pages[site]?.load(URLRequest(url: site.home)) } else if site == wardrobe.site { trouble.isHidden = false; cover.alpha = 0 }
            return
        }
        if text == "film" { roll(site); return }
        // a video has the whole glass: it may be turned on its side, and nothing else may
        if text.hasPrefix("whole ") { Door.sideways(text == "whole on", in: view.window?.windowScene); return }
        // the page says it is shorter than the glass it has. One point less and back again, and the iPhone tells it the truth
        if text == "short" {
            guard lifted == 0, full.contains(site), let tall = talls[site] else { return }
            tall.constant = -1
            Task { @MainActor [weak self] in try? await Task.sleep(for: .milliseconds(80)); self?.fit() }
            return
        }
        if text == "picture gone" { if site == wardrobe.site { putAway() }; return }
        reveal(site)
        if text.hasPrefix("busy") { if working.insert(site).inserted { bell.offer(wardrobe.rings) { [weak self] in self?.working.contains(site) == true } } } else { working.remove(site) }
        if text.contains(" edge") { reachesEdge.insert(site) } else { reachesEdge.remove(site) }
        if text.contains(" full") { full.insert(site) } else { full.remove(site) }
        (pages[site] as? Glass)?.full = full.contains(site)
        fit()
        (pages[site] as? Glass)?.big = reachesEdge.contains(site) ? wardrobe.size : 1
        guard site == wardrobe.site else { return }
        trouble.isHidden = true
        below.isHidden = reachesEdge.contains(site)
        fresh = text.hasPrefix("home")
        above.alpha = clock()
        veil.alpha = lifted > 0 && !fresh ? 1 : 0
        place()
        settled = false
        if text.hasPrefix("home"), !UserDefaults.standard.bool(forKey: "shown the tie") { UserDefaults.standard.set(true, forKey: "shown the tie"); pointOut() }
        settle()
    }

    private func settle() {
        setNeedsStatusBarAppearanceUpdate()
        tie.tintColor = wardrobe.look.ui("head")
        trouble.wear(wardrobe.look)
        glow.wear(wardrobe.look, home: fresh)
        view.backgroundColor = wardrobe.look.door
        watch()
    }

    /// The picture sinks, drifts and grows dark for a while after something changes, and the strip behind the clock goes along with it.
    /// A few tiny looks, further and further apart, and then none at all: looking takes time away from everything that moves.
    private func watch(after rest: Double = 0) {
        follow?.cancel()
        follow = Task { @MainActor [weak self] in
            if rest > 0 { try? await Task.sleep(for: .seconds(rest)) }
            for pause in [0.12, 0.35, 0.6, 1.0, 1.6, 2.4, 4, 8] {
                try? await Task.sleep(for: .seconds(pause))
                guard !Task.isCancelled, let self else { return }
                if self.view.window != nil, self.presentedViewController == nil { await self.match() }
            }
        }
    }

    private func match() async {
        guard view.window != nil, page.bounds.width > 0 else { return }
        let page = self.page, box = page.bounds.inset(by: page.safeAreaInsets), up = lifted > 0
        let top = up ? await ground(of: page, at: box.minY + lifted) : await line(of: page, at: box.minY)
        let bottom = below.isHidden ? nil : await line(of: page, at: box.maxY - 2)
        // the weave only needs one good look for each theme and place
        let cloth_ = "\(wardrobe.on) \(fresh) \(wardrobe.size)"
        if !up, woven != cloth_, let new = await grain(of: page, at: box.minY) { weave = new; if settled { woven = cloth_ } }
        settled = true
        guard page === self.page, up == (lifted > 0) else { return }
        if let bottom, bottom.dots != shown[below] {
            shown[below] = bottom.dots
            UIView.transition(with: below, duration: 0.3, options: [.transitionCrossDissolve, .allowUserInteraction]) { self.below.image = bottom.image }
        }
        guard let top else { return }
        let key = top.dots + [UInt8(min(255, (weave?.rough ?? 0) * 2)), up ? 1 : 0]
        guard key != shown[above] else { return }
        shown[above] = key
        let strip = cloth(top.image, tall: above.bounds.height, plain: up), edge = up ? cloth(top.image, tall: veil.bounds.height, plain: true) : nil
        UIView.transition(with: above, duration: 0.3, options: [.transitionCrossDissolve, .allowUserInteraction]) { self.above.image = strip ?? top.image }
        veil.image = edge ?? top.image
        // what shows at the round corners of the keyboard
        if up, fresh { view.backgroundColor = wardrobe.look.ui(wardrobe.look.colors["home"] != nil ? "home" : "page") } else if up { view.backgroundColor = UIColor(red: top.exact[0], green: top.exact[1], blue: top.exact[2], alpha: 1) } else { view.backgroundColor = wardrobe.look.door }
    }

    /// The weave of the page: what is left of its top edge when you take the colors away. Paper, velvet or canvas, a few millimeters of it.
    private struct Weave { let wide: Int, high: Int, bits: [Int8], rough: Int }

    private func pixels(_ image: CGImage, _ wide: Int, _ high: Int) -> [UInt8]? {
        guard let space = CGColorSpace(name: CGColorSpace.sRGB) else { return nil }
        var dots = [UInt8](repeating: 0, count: wide * high * 4)
        guard let paper = CGContext(data: &dots, width: wide, height: high, bitsPerComponent: 8, bytesPerRow: wide * 4, space: space, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return nil }
        paper.interpolationQuality = .medium
        paper.draw(image, in: CGRect(x: 0, y: 0, width: wide, height: high))
        return dots
    }

    private func grain(of page: WKWebView, at y: CGFloat) async -> Weave? {
        let setup = WKSnapshotConfiguration()
        setup.rect = CGRect(x: 0, y: y, width: page.bounds.width, height: 8)
        setup.afterScreenUpdates = false
        guard let image = try? await page.takeSnapshot(configuration: setup).cgImage, image.width > 200, image.height > 4 else { return nil }
        let wide = image.width, high = image.height, part = max(1, wide / 48)
        guard let dots = pixels(image, wide, high), dots[3] > 200 else { return nil }
        // the average of each small piece, and how far every dot is from it
        var bits = [Int8](repeating: 0, count: wide * high * 3), sizes: [Int] = []
        for k in 0..<3 {
            var means: [Int] = []
            for from in stride(from: 0, to: wide, by: part) {
                var sum = 0, n = 0
                for x in from..<min(wide, from + part) { for row in 0..<high { sum += Int(dots[(row * wide + x) * 4 + k]); n += 1 } }
                means.append(sum * 16 / max(1, n))
            }
            for x in 0..<wide {
                let spot = max(0, min((means.count - 1) * 16, (x * 16) / part - 8)), a = spot / 16, b = min(means.count - 1, a + 1), t = spot % 16
                let mean = (means[a] * (16 - t) + means[b] * t) / 16
                for row in 0..<high {
                    let off = (Int(dots[(row * wide + x) * 4 + k]) * 16 - mean) / 16
                    bits[(row * wide + x) * 3 + k] = Int8(max(-60, min(60, off)))
                    if k == 1, (row * wide + x) % 7 == 0 { sizes.append(abs(off)) }
                }
            }
        }
        // anything far outside the weave is a letter or a button, and stays out of it
        let middle = sizes.sorted()[sizes.count / 2], most = Int8(max(3, min(60, middle * 5)))
        for i in bits.indices { if bits[i] > most { bits[i] = most } else if bits[i] < -most { bits[i] = -most } }
        return Weave(wide: wide, high: high, bits: bits, rough: middle)
    }

    /// The colors with the weave put back, going up from the edge of the page: first a mirror of it, so there is no seam, then more of the same.
    private func cloth(_ colors: UIImage, tall: CGFloat, plain: Bool) -> UIImage? {
        guard let weave, weave.rough > 0, let base = colors.cgImage, let space = CGColorSpace(name: CGColorSpace.sRGB) else { return nil }
        let wide = weave.wide, high = Int(tall * CGFloat(wide) / max(1, view.bounds.width)), fine = weave.rough < 9
        guard high > 0, !plain || fine, let under = pixels(base, wide, 1) else { return nil }
        var dots = [UInt8](repeating: 255, count: wide * high * 4)
        for up in 0..<high {
            let lap = up / weave.high, step = up % weave.high, from = lap % 2 == 0 ? step : weave.high - 1 - step, shift = fine ? (lap * 397) % wide : 0, row = high - 1 - up
            for x in 0..<wide {
                let source = (from * wide + (x + shift) % wide) * 3
                for k in 0..<3 { dots[(row * wide + x) * 4 + k] = UInt8(max(0, min(255, Int(under[x * 4 + k]) + Int(weave.bits[source + k])))) }
            }
        }
        guard let image = CGContext(data: &dots, width: wide, height: high, bitsPerComponent: 8, bytesPerRow: wide * 4, space: space, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)?.makeImage() else { return nil }
        return UIImage(cgImage: image)
    }

    private func paint(_ top: UIColor, _ bottom: UIColor) {
        above.image = nil
        below.image = nil
        shown = [:]
        above.backgroundColor = top
        below.backgroundColor = bottom
    }

    /// The ground color along one thin line of the page, left to right. Each step is the middle value of its neighborhood, so letters passing by
    /// don't count, and then the steps are blurred into each other. Stretched behind the clock, the picture seems to go on to the top of the glass.
    private func line(of page: WKWebView, at y: CGFloat) async -> (image: UIImage, dots: [UInt8], exact: [CGFloat])? {
        let setup = WKSnapshotConfiguration()
        setup.rect = CGRect(x: 0, y: y, width: page.bounds.width, height: y > page.bounds.midY ? 1 : 6)
        setup.afterScreenUpdates = false
        setup.snapshotWidth = 64
        guard let image = try? await page.takeSnapshot(configuration: setup).cgImage, let space = CGColorSpace(name: CGColorSpace.sRGB) else { return nil }
        let wide = 96, info = CGImageAlphaInfo.premultipliedLast.rawValue
        var dots = [UInt8](repeating: 0, count: wide * 4)
        guard let paper = CGContext(data: &dots, width: wide, height: 1, bitsPerComponent: 8, bytesPerRow: wide * 4, space: space, bitmapInfo: info) else { return nil }
        paper.draw(image, in: CGRect(x: 0, y: 0, width: wide, height: 1))
        guard dots[3] > 200 else { return nil }
        let colors: [[Int]] = (0..<wide).map { x in (0..<3).map { Int(dots[x * 4 + $0]) } }
        func light(_ c: [Int]) -> Int { c[0] * 3 + c[1] * 6 + c[2] }
        func near(_ x: Int, _ reach: Int) -> ArraySlice<[Int]> { colors[max(0, x - reach)...min(wide - 1, x + reach)] }
        let middle: [[Int]] = (0..<wide).map { x in
            let some = near(x, 7).sorted { light($0) < light($1) }
            return some[some.count / 2]
        }
        for x in 0..<wide {
            let some = middle[max(0, x - 4)...min(wide - 1, x + 4)]
            for k in 0..<3 { dots[x * 4 + k] = UInt8(some.reduce(0) { $0 + $1[k] } / some.count) }
        }
        guard let soft = CGContext(data: &dots, width: wide, height: 1, bitsPerComponent: 8, bytesPerRow: wide * 4, space: space, bitmapInfo: info)?.makeImage() else { return nil }
        return (UIImage(cgImage: soft), dots.map { $0 / 3 }, [])
    }

    /// While you write, words pass right under the clock. So only the one color behind them counts: the middle value of a whole band of the page.
    private func ground(of page: WKWebView, at y: CGFloat) async -> (image: UIImage, dots: [UInt8], exact: [CGFloat])? {
        let setup = WKSnapshotConfiguration()
        setup.rect = CGRect(x: 0, y: y, width: page.bounds.width, height: 16)
        setup.afterScreenUpdates = false
        setup.snapshotWidth = 64
        guard let image = try? await page.takeSnapshot(configuration: setup).cgImage, let space = CGColorSpace(name: CGColorSpace.sRGB) else { return nil }
        let wide = 96, high = 16, info = CGImageAlphaInfo.premultipliedLast.rawValue
        var dots = [UInt8](repeating: 0, count: wide * high * 4)
        guard let paper = CGContext(data: &dots, width: wide, height: high, bitsPerComponent: 8, bytesPerRow: wide * 4, space: space, bitmapInfo: info) else { return nil }
        paper.interpolationQuality = .none
        paper.draw(image, in: CGRect(x: 0, y: 0, width: wide, height: high))
        guard dots[3] > 200 else { return nil }
        var one: [UInt8] = []
        for k in 0..<3 {
            let all = stride(from: k, to: dots.count, by: 4).map { dots[$0] }.sorted()
            one.append(all[all.count / 2])
        }
        one.append(255)
        guard let flat = CGContext(data: &one, width: 1, height: 1, bitsPerComponent: 8, bytesPerRow: 4, space: space, bitmapInfo: info)?.makeImage() else { return nil }
        return (UIImage(cgImage: flat), one.map { $0 / 3 }, one.map { CGFloat($0) / 255 })
    }

    /// The shape of the page, for finding out why something looks off. None of your words are in it.
    func report() async -> Bool {
        guard let text = await page.ask("return window.dressCode?.outline() ?? ''", in: world) as? String, !text.isEmpty else { return false }
        let pace = (await page.ask("return await window.dressCode?.pace()", in: world) as? String) ?? ""
        let scroll = page.scrollView, sizes = [page.frame.minY, page.frame.height, scroll.contentSize.width, scroll.contentSize.height, scroll.contentOffset.y, scroll.contentInset.bottom, scroll.zoomScale, tallest, lifted].map { String(format: "%.1f", $0) }.joined(separator: " ")
        UIPasteboard.general.string = "Dress Code report, \(wardrobe.look.name), iOS \(UIDevice.current.systemVersion), words \(wardrobe.size)\n\(pace)\n\(sizes)\n" + text
        return true
    }
}

/// Listens to stage.js without keeping the room alive.
private final class Ear: NSObject, WKScriptMessageHandler {
    weak var room: Room?
    let site: Site
    init(_ room: Room, _ site: Site) { self.room = room; self.site = site }
    func userContentController(_ all: WKUserContentController, didReceive message: WKScriptMessage) {
        if let text = message.body as? String { room?.heard(text, from: site) } else if let note = message.body as? [String: Any] { room?.opened(note, from: site) }
    }
}

// MARK: - Being a good browser

extension Room: WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
    private func isOurs(_ url: URL) -> Bool {
        guard let host = url.host?.lowercased() else { return true }
        return Site.ours.contains { host == $0 || host.hasSuffix("." + $0) }
    }

    private func isGoogleSignIn(_ url: URL?) -> Bool { url?.host?.lowercased() == "accounts.google.com" }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
        guard let url = action.request.url else { return .cancel }
        if action.shouldPerformDownload { return .download }
        guard action.targetFrame?.isMainFrame ?? true else { return .allow }
        if isGoogleSignIn(url) { explainGoogle(); return .cancel }
        if let scheme = url.scheme, !["http", "https", "about", "blob", "data"].contains(scheme) {
            if action.navigationType == .linkActivated { await UIApplication.shared.open(url) }
            return .cancel
        }
        if action.navigationType == .linkActivated, !isOurs(url) { read(url); return .cancel }
        return .allow
    }

    func webView(_ webView: WKWebView, decidePolicyFor response: WKNavigationResponse) async -> WKNavigationResponsePolicy {
        let file = (response.response as? HTTPURLResponse)?.value(forHTTPHeaderField: "Content-Disposition")?.lowercased().hasPrefix("attachment") ?? false
        return file || !response.canShowMIMEType ? .download : .allow
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        settle()
        // somewhere you sign in: show it as it is
        if let site = pages.first(where: { $0.value === webView })?.key, let host = webView.url?.host, !host.hasSuffix("claude.ai"), !host.hasSuffix("chatgpt.com") { reveal(site) }
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        let code = (error as NSError).code
        guard webView === page, code != NSURLErrorCancelled, code != 102 else { return } // 102: we opened it somewhere else
        trouble.isHidden = false
        cover.alpha = 0
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.reload() }

    /// A link that wants its own window. Signing in gets a small one, everything else opens to read.
    func webView(_ webView: WKWebView, createWebViewWith setup: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        guard let url = action.request.url else { return nil }
        if isGoogleSignIn(url) { explainGoogle(); return nil }
        if url.absoluteString != "about:blank", !url.absoluteString.isEmpty, !isOurs(url) { read(url); return nil }
        let window = WKWebView(frame: view.bounds, configuration: setup)
        window.navigationDelegate = self
        window.uiDelegate = self
        let holder = UIViewController()
        holder.view = window
        (presentedViewController ?? self).present(holder, animated: true)
        return window
    }

    func webViewDidClose(_ webView: WKWebView) { if presentedViewController?.view === webView { dismiss(animated: true) } }

    private func read(_ url: URL) {
        guard ["http", "https"].contains(url.scheme) else { return }
        (presentedViewController ?? self).present(SFSafariViewController(url: url), animated: true)
    }

    private func explainGoogle() {
        let name = wardrobe.site.name
        let note = UIAlertController(title: "Use your email here", message: "Google doesn’t allow its sign-in button inside other apps. Type the same address into the email box instead, and \(name) sends you a code.", preferredStyle: .alert)
        note.addAction(UIAlertAction(title: "OK", style: .default))
        (presentedViewController ?? self).present(note, animated: true)
    }

    private func say(_ title: String, _ text: String?) {
        let note = UIAlertController(title: title, message: text, preferredStyle: .alert)
        note.addAction(UIAlertAction(title: "OK", style: .default))
        (presentedViewController ?? self).present(note, animated: true)
    }

    // The microphone and the camera: iOS still asks you the first time.
    func webView(_ webView: WKWebView, decideMediaCapturePermissionsFor origin: WKSecurityOrigin, initiatedBy frame: WKFrameInfo, type: WKMediaCaptureType) async -> WKPermissionDecision {
        URL(string: "https://\(origin.host)").map(isOurs) == true ? .grant : .deny
    }

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo) async {
        _ = await ask(message, field: nil, cancel: false)
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo) async -> Bool {
        await ask(message, field: nil, cancel: true) != nil
    }

    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?, initiatedByFrame frame: WKFrameInfo) async -> String? {
        await ask(prompt, field: defaultText ?? "", cancel: true)
    }

    private func ask(_ text: String, field: String?, cancel: Bool) async -> String? {
        await withCheckedContinuation { answer in
            let box = UIAlertController(title: nil, message: text, preferredStyle: .alert)
            if let field { box.addTextField { $0.text = field } }
            if cancel { box.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in answer.resume(returning: nil) }) }
            box.addAction(UIAlertAction(title: "OK", style: .default) { [weak box] _ in answer.resume(returning: box?.textFields?.first?.text ?? "") })
            (presentedViewController ?? self).present(box, animated: true)
        }
    }

    // Files Claude or ChatGPT made for you: saved, then handed to the share sheet.
    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) { download.delegate = self }
    func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) { download.delegate = self }

    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename name: String) async -> URL? {
        let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        let file = folder.appendingPathComponent(name)
        saved[ObjectIdentifier(download)] = file
        return file
    }

    func downloadDidFinish(_ download: WKDownload) {
        guard let file = saved.removeValue(forKey: ObjectIdentifier(download)) else { return }
        let share = UIActivityViewController(activityItems: [file], applicationActivities: nil)
        share.popoverPresentationController?.sourceView = tie
        (presentedViewController ?? self).present(share, animated: true)
    }

    func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
        saved[ObjectIdentifier(download)] = nil
        say("That file didn’t download", error.localizedDescription)
    }
}

extension Room: UIGestureRecognizerDelegate {
    func gestureRecognizer(_ one: UIGestureRecognizer, shouldRecognizeSimultaneouslyWith other: UIGestureRecognizer) -> Bool { true }
}

extension WKWebView {
    /// Takes away the bar with arrows that sits on top of the keyboard in a browser.
    func hideKeyboardBar() {
        guard let content = scrollView.subviews.first(where: { String(describing: type(of: $0)).hasPrefix("WKContent") }), let old = object_getClass(content) else { return }
        let name = "DressCode" + NSStringFromClass(old), ask = #selector(getter: UIResponder.inputAccessoryView)
        if NSClassFromString(name) == nil {
            guard let fresh = objc_allocateClassPair(old, name, 0), let method = class_getInstanceMethod(UIResponder.self, ask) else { return }
            let none: @convention(block) (AnyObject) -> UIView? = { _ in nil }
            class_addMethod(fresh, ask, imp_implementationWithBlock(none), method_getTypeEncoding(method))
            objc_registerClassPair(fresh)
        }
        if let new = NSClassFromString(name) { object_setClass(content, new) }
    }
}

/// A page that leaves the keyboard to us. By itself it would shrink and scroll each time the keyboard moves, which is what makes a web page feel like one.
private final class Glass: WKWebView {
    override init(frame: CGRect, configuration: WKWebViewConfiguration) {
        super.init(frame: frame, configuration: configuration)
        ignoreKeyboard()
    }
    override func didMoveToWindow() { super.didMoveToWindow(); ignoreKeyboard() }

    private func ignoreKeyboard() {
        for name in [UIResponder.keyboardWillShowNotification, UIResponder.keyboardDidShowNotification, UIResponder.keyboardWillHideNotification, UIResponder.keyboardDidHideNotification, UIResponder.keyboardWillChangeFrameNotification, UIResponder.keyboardDidChangeFrameNotification] {
            NotificationCenter.default.removeObserver(self, name: name, object: nil)
        }
    }
    required init?(coder: NSCoder) { fatalError() }

    /// The space by the home bar stays the same when the page rides up.
    override var safeAreaInsets: UIEdgeInsets { UIEdgeInsets(top: full ? (window?.safeAreaInsets.top ?? super.safeAreaInsets.top) / big : 0, left: 0, bottom: (window?.safeAreaInsets.bottom ?? super.safeAreaInsets.bottom) / big, right: 0) }
    /// With bigger words the page measures in bigger steps, so the same space is fewer of them.
    var full = true { didSet { if full != oldValue { safeAreaInsetsDidChange() } } }
    var big: CGFloat = 1 { didSet { if big != oldValue { safeAreaInsetsDidChange() } } }
}

private extension UIView {
    /// You can scroll and read while you write, and scrolling never moves the keyboard.
    func leaveKeyboardAlone() {
        if let scroll = self as? UIScrollView, scroll.keyboardDismissMode != .none { scroll.keyboardDismissMode = .none }
        subviews.forEach { $0.leaveKeyboardAlone() }
    }
}

/// "Your answer is ready", when it gets ready soon after you leave. An iPhone gives an app about half a minute once you have gone, so a long job can finish without us.
/// It happens on this phone alone: nothing is sent anywhere, and the note doesn't say what the answer is.
@MainActor final class Bell {
    private var awake = UIBackgroundTaskIdentifier.invalid, listening: Task<Void, Never>?

    /// The first time an answer takes a while, ask if you'd like to be told. The iPhone asks only once, ever.
    func offer(_ wanted: Bool, still: @escaping () -> Bool) {
        guard wanted, !UserDefaults.standard.bool(forKey: "offered to ring") else { return }
        Task { @MainActor in
            try? await Task.sleep(for: .seconds(6))
            guard still(), UIApplication.shared.applicationState == .active else { return }
            UserDefaults.standard.set(true, forKey: "offered to ring")
            Self.ask()
        }
    }
    static func ask() { Task { _ = try? await UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound]) } }

    func wait(for name: String, until done: @escaping () async -> Bool) {
        hush()
        awake = UIApplication.shared.beginBackgroundTask(withName: "waiting for the answer") { [weak self] in MainActor.assumeIsolated { self?.hush(false) } }
        listening = Task { @MainActor [weak self] in
            let ready = await done()
            guard !Task.isCancelled, ready, UIApplication.shared.applicationState != .active else { self?.hush(false); return }
            let note = UNMutableNotificationContent()
            note.title = name
            note.body = "Your answer is ready."
            note.sound = .default
            try? await UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: "ready", content: note, trigger: nil))
            self?.hush(false)
        }
    }

    /// Stop listening. When you are back, the note goes too.
    func hush(_ back: Bool = true) {
        listening?.cancel()
        listening = nil
        if back { UNUserNotificationCenter.current().removeDeliveredNotifications(withIdentifiers: ["ready"]) }
        if awake != .invalid { UIApplication.shared.endBackgroundTask(awake); awake = .invalid }
    }
}

/// The theme's color, turned up, for the keyboard to lie on.
private final class Glow: UIView {
    override class var layerClass: AnyClass { CAGradientLayer.self }

    func wear(_ look: Look, home: Bool) {
        func strong(_ name: String) -> UIColor {
            var h: CGFloat = 0, s: CGFloat = 0, b: CGFloat = 0, a: CGFloat = 0
            look.ui(name).getHue(&h, saturation: &s, brightness: &b, alpha: &a)
            // a gray theme keeps its gray
            let much = s < 0.09 ? s : min(0.9, s * 1.15 + 0.04)
            return UIColor(hue: h, saturation: look.dark ? much : min(0.55, much), brightness: look.dark ? min(0.82, b * 1.5 + 0.34) : 1, alpha: 1)
        }
        let page = strong(home && look.colors["home"] != nil ? "home" : "page"), line = strong("line")
        (layer as? CAGradientLayer)?.colors = [page.cgColor, page.cgColor, line.cgColor]
        (layer as? CAGradientLayer)?.locations = [0, 0.55, 1]
    }
}

/// Talks to the page in WebKit's own words. Swift's shorter ones sit in a library that came with iOS 26, and an app that uses them won't open on anything older.
extension WKWebView {
    func tell(_ code: String, in world: WKContentWorld) { __evaluateJavaScript(code, inFrame: nil, in: world, completionHandler: nil) }
    func give(_ words: [String: Any], to code: String, in world: WKContentWorld) { __callAsyncJavaScript(code, arguments: words, inFrame: nil, in: world, completionHandler: nil) }
    func ask(_ code: String, in world: WKContentWorld) async -> Any? {
        await withCheckedContinuation { back in __callAsyncJavaScript(code, arguments: nil, inFrame: nil, in: world) { answer, _ in back.resume(returning: answer) } }
    }
}
