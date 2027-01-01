import SwiftUI

/// Every theme at once, who made what, the app's icon, and how it all works.
struct More: View {
    @ObservedObject var wardrobe: Wardrobe
    /// The one in front of you among the big pictures. On the page it is the one you are wearing.
    var front: Look? = nil
    /// The page, when this opens over it.
    var room: Room? = nil
    let pick: (Look) -> Void
    @State private var coach = false
    @State private var copied = false

    private var look: Look { front ?? wardrobe.look }

    private struct Icon { let name: String?, picture, words: String }
    private let icons = [
        Icon(name: nil, picture: "icon-tie.jpg", words: "Bow tie"), Icon(name: "IconFig", picture: "icon-fig.jpg", words: "Fig"),
        Icon(name: "IconOctopus", picture: "icon-octopus.jpg", words: "Octopus"), Icon(name: "IconOcean", picture: "icon-ocean.jpg", words: "Ocean"),
    ]

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 30) {
                VStack(alignment: .leading, spacing: 18) {
                    if let room { sites(room) }
                    Toggle("Animations", isOn: $wardrobe.moves).font(.charter(18)).foregroundStyle(look.color("a"))
                }
                LazyVGrid(columns: [GridItem(.adaptive(minimum: 96), spacing: 14, alignment: .top)], spacing: 18) {
                    ForEach(wardrobe.looks) { card($0) }
                }
                label
                if room != nil {
                    part("Size of the words") {
                        Picker("Size of the words", selection: $wardrobe.size) { Text("Small").tag(0.9); Text("Normal").tag(1.0); Text("Big").tag(1.12); Text("Bigger").tag(1.25) }.pickerStyle(.segmented)
                    }
                }
                if room != nil {
                    part("The bow tie") {
                        Picker("The bow tie", selection: $wardrobe.tie) { Text("Always there").tag(0); Text("New chats").tag(1); Text("Hidden").tag(2) }.pickerStyle(.segmented)
                        Text("You can also swipe in from the right edge to open this, anywhere.").foregroundStyle(look.color("mute"))
                    }
                }
                if room != nil {
                    part("When an answer is ready") {
                        Toggle("Tell me if I’ve left the app", isOn: $wardrobe.rings).foregroundStyle(look.color("a"))
                        Text("This works for about half a minute after you leave. An iPhone doesn’t let an app listen longer than that. For long jobs, keep notifications on in the official \(wardrobe.site.name) app.").foregroundStyle(look.color("mute"))
                    }
                }
                part("The icon on your Home Screen") {
                    HStack(spacing: 14) {
                        ForEach(icons, id: \.picture) { icon in
                            Button { wardrobe.wear(icon: icon.name) } label: {
                                VStack(spacing: 7) {
                                    Image(uiImage: UIImage(named: icon.picture) ?? UIImage()).resizable().frame(width: 58, height: 58).clipShape(RoundedRectangle(cornerRadius: 13, style: .continuous))
                                    line(wardrobe.icon == icon.name).frame(width: 30)
                                }
                            }
                            .buttonStyle(.plain).accessibilityLabel(icon.words)
                            .accessibilityAddTraits(wardrobe.icon == icon.name ? .isSelected : [])
                        }
                    }
                }
                part("In Safari too") {
                    Text(wardrobe.ready ? "It’s on. Claude and ChatGPT wear your theme in Safari as well." : "Prefer Safari? Turn on its add-on once, and Claude and ChatGPT wear your theme there as well.")
                    if wardrobe.ready {
                        Button("Open \(wardrobe.site.name) in Safari") { wardrobe.open(wardrobe.site) }.press(look)
                        Button("Change its settings") { wardrobe.turnOn() }.press(look)
                    } else { Button("Show me how") { coach = true }.press(look) }
                }
                part("Good to know") {
                    if let room { Button("Page stuck? Load it again") { room.dismiss(animated: true); room.reload() }.press(look) }
                    if let room { Button(copied ? "Copied. Paste it to whoever is helping you" : "Something looks off? Copy a report") { Task { copied = await room.report() } }.press(look) }
                    Text("Dress Code adds styling and pictures. It collects nothing and sends nothing anywhere. Your chats stay between you and \(wardrobe.site.name).")
                    if let page = URL(string: "https://emiliohurtado.github.io/dress-code/privacy.html") { Link("Privacy and help", destination: page).press(look) }
                    Text("Unofficial. Not made or endorsed by Anthropic or OpenAI.").foregroundStyle(look.color("mute"))
                }
            }
            .padding(.horizontal, 20).padding(.top, 28).padding(.bottom, 40)
        }
        .background(look.color("page").ignoresSafeArea())
        .presentationBackground(look.color("page"))
        .presentationDragIndicator(.visible)
        .environment(\.colorScheme, look.dark ? .dark : .light)
        .tint(look.color("head"))
        .animation(.easeInOut(duration: 0.35), value: look)
        .sheet(isPresented: $coach) { Coach(wardrobe: wardrobe, look: look) }
    }

    private func sites(_ room: Room) -> some View {
        VStack(alignment: .leading, spacing: 14) {
            Text("What should \(wardrobe.site.name) wear?").font(.charter(25, bold: true, relativeTo: .title2)).foregroundStyle(look.color("q"))
            HStack(spacing: 24) {
                ForEach(Site.allCases, id: \.self) { site in
                    Button { room.go(site) } label: {
                        Text(site.name).font(.charter(18)).foregroundStyle(look.color(site == wardrobe.site ? "q" : "mute"))
                            .padding(.vertical, 6).overlay(alignment: .bottom) { line(site == wardrobe.site) }.contentShape(Rectangle())
                    }
                    .buttonStyle(.plain).accessibilityAddTraits(site == wardrobe.site ? .isSelected : [])
                }
                Spacer()
                Button("See them big") { room.leave() }.font(.charter(18)).foregroundStyle(look.color("a")).buttonStyle(.plain)
            }
        }
    }

    private func card(_ item: Look) -> some View {
        Button { pick(item) } label: {
            VStack(alignment: .leading, spacing: 7) {
                Image(uiImage: UIImage(named: "pic-\(item.id).jpg") ?? UIImage()).resizable().aspectRatio(330 / 638, contentMode: .fit)
                    .clipShape(RoundedRectangle(cornerRadius: 11, style: .continuous))
                Text(item.name).font(.charter(15, bold: item.id == wardrobe.on, relativeTo: .subheadline)).foregroundStyle(look.color(item.id == wardrobe.on ? "q" : "a"))
                    .lineLimit(1).minimumScaleFactor(0.8).padding(.bottom, 5).overlay(alignment: .bottomLeading) { line(item.id == wardrobe.on) }
            }
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain).accessibilityLabel(item.name).accessibilityHint(item.line)
        .accessibilityAddTraits(item.id == wardrobe.on ? .isSelected : [])
    }

    /// Whose work this is. Always here, never hidden in a menu.
    private var label: some View {
        part(look.name) {
            ForEach(Array(look.source.enumerated()), id: \.offset) { _, work in
                let words = [work.title, work.artist, work.year].compactMap { $0 }.filter { !$0.isEmpty }.joined(separator: ", ")
                if let link = work.link.flatMap(URL.init(string:)) { Link(destination: link) { Text("After \(words)") }.press(look) } else { Text("After \(words)") }
            }
            if let name = look.cause?.name, let link = look.cause?.link.flatMap(URL.init(string:)) { Link("Like it? Support \(name)", destination: link).press(look) }
            if !look.by.isEmpty {
                if let page = look.maker.flatMap({ URL(string: "https://emiliohurtado.github.io/dress-code/by/\($0)/") }) { Link("Theme by \(look.by)", destination: page).press(look) } else { Text("Theme by \(look.by)") }
            }
            if let page = look.page { ShareLink(item: page, subject: Text(look.name)) { Text("Show someone this theme") }.press(look) }
        }
    }

    private func part<Inside: View>(_ title: String, @ViewBuilder _ inside: () -> Inside) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(title).font(.charter(20, bold: true, relativeTo: .title3)).foregroundStyle(look.color("q"))
            inside()
        }
        .font(.charter(16)).multilineTextAlignment(.leading).foregroundStyle(look.color("a")).frame(maxWidth: .infinity, alignment: .leading)
    }

    private func line(_ on: Bool) -> some View { look.color("head").frame(height: 2).opacity(on ? 1 : 0) }
}

private extension View {
    /// Something you can press.
    func press(_ look: Look) -> some View { buttonStyle(.plain).foregroundStyle(look.color("head")) }
}
