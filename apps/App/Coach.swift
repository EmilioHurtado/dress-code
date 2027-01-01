import SwiftUI

/// Shows how to turn it on, with a moving picture of the exact screen you are about to see.
struct Coach: View {
    @ObservedObject var wardrobe: Wardrobe
    let look: Look
    @Environment(\.dismiss) private var dismiss
    @State private var beat = 0

    var body: some View {
        VStack(spacing: 0) {
            Text(wardrobe.ready ? "That’s it. It’s on." : "Turn it on in Safari")
                .font(.charter(30, bold: true, relativeTo: .title)).foregroundStyle(look.color("q")).padding(.top, 40)
            Text(wardrobe.ready ? "Claude and ChatGPT wear whatever you pick, in Safari too." : "iPhones ask you to do this part yourself. You never have to do it again.")
                .font(.charter(18)).foregroundStyle(look.color("a")).multilineTextAlignment(.center).padding(.top, 10).fixedSize(horizontal: false, vertical: true)
            Spacer(minLength: 20)
            settings
            Spacer(minLength: 20)
            VStack(alignment: .leading, spacing: 11) {
                let first = Wardrobe.asks ? 0 : 1
                if !Wardrobe.asks { step(1, "In Settings, go to Apps, Safari, Extensions, Dress Code", done: wardrobe.ready) }
                step(first + 1, "Switch on Allow Extension", done: wardrobe.ready)
                step(first + 2, "Tap claude.ai, then Allow", done: wardrobe.ready && !Wardrobe.asks)
                step(first + 3, "Go back, and do the same for chatgpt.com", done: wardrobe.ready && !Wardrobe.asks)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            Spacer(minLength: 20)
            Button { if wardrobe.ready { dismiss() } else { wardrobe.turnOn() } } label: {
                Text(wardrobe.ready ? "Done" : Wardrobe.asks ? "Take me there" : "Open Settings").font(.charter(20, bold: true)).frame(maxWidth: .infinity).padding(.vertical, 15)
                    .foregroundStyle(look.color("page")).background(look.color("q"), in: RoundedRectangle(cornerRadius: 10, style: .continuous))
            }
            .buttonStyle(.plain)
            Text(Wardrobe.asks ? "If it opens the wrong page: Settings, Apps, Safari, Extensions, Dress Code." : "Then open claude.ai in Safari, and your theme is on.")
                .font(.charter(14, relativeTo: .footnote)).foregroundStyle(look.color("mute")).multilineTextAlignment(.center).padding(.top, 12)
        }
        .padding(.horizontal, 26).padding(.bottom, 18)
        .presentationBackground(look.color("page"))
        .presentationDragIndicator(.visible)
        .environment(\.colorScheme, look.dark ? .dark : .light)
        .task {
            while !Task.isCancelled {
                for (b, rest) in [(0, 1.1), (1, 1.5), (2, 1.1), (3, 1.2), (4, 2.2)] {
                    withAnimation(.spring(duration: 0.5)) { beat = b }
                    try? await Task.sleep(for: .seconds(rest))
                }
            }
        }
    }

    /// The page in Settings, simplified, with a finger doing what you are about to do.
    private var settings: some View {
        VStack(spacing: 12) {
            row { Text("Allow Extension"); Spacer(); toggle }
            VStack(spacing: 0) {
                row(plain: true) { Text("claude.ai"); Spacer(); Text(beat >= 3 ? "Allow" : "Ask").foregroundStyle(.secondary).contentTransition(.opacity); chevron }
                Divider().padding(.leading, 16)
                row(plain: true) { Text("chatgpt.com"); Spacer(); Text(beat >= 4 ? "Allow" : "Ask").foregroundStyle(.secondary).contentTransition(.opacity); chevron }
            }
            .background(Color(uiColor: .secondarySystemGroupedBackground), in: RoundedRectangle(cornerRadius: 18, style: .continuous))
        }
        .font(.system(size: 17))
        .padding(16)
        .background(Color(uiColor: .systemGroupedBackground), in: RoundedRectangle(cornerRadius: 28, style: .continuous))
        .overlay(alignment: .topTrailing) {
            Circle().fill(look.color("head").opacity(0.55)).overlay(Circle().stroke(.white.opacity(0.9), lineWidth: 2)).frame(width: 34, height: 34)
                .offset(x: -34, y: [26, 26, 92, 92, 139][beat]).scaleEffect(beat == 1 || beat == 3 ? 0.8 : 1)
        }
        .accessibilityHidden(true)
    }

    private var toggle: some View {
        Capsule().fill(beat >= 1 ? Color.green : Color(uiColor: .systemGray4)).frame(width: 51, height: 31)
            .overlay(alignment: beat >= 1 ? .trailing : .leading) { Circle().fill(.white).padding(2).shadow(radius: 1) }
    }
    private var chevron: some View { Image(systemName: "chevron.right").font(.system(size: 13, weight: .semibold)).foregroundStyle(.tertiary) }

    private func row<Inside: View>(plain: Bool = false, @ViewBuilder _ inside: () -> Inside) -> some View {
        HStack(spacing: 8) { inside() }.padding(.horizontal, 16).frame(height: 47)
            .background(plain ? Color.clear : Color(uiColor: .secondarySystemGroupedBackground), in: RoundedRectangle(cornerRadius: 18, style: .continuous))
    }

    private func step(_ n: Int, _ text: String, done: Bool) -> some View {
        HStack(alignment: .firstTextBaseline, spacing: 12) {
            Text(done ? "✓" : "\(n)").font(.charter(18, bold: true)).foregroundStyle(look.color("head")).frame(width: 18)
            Text(text).font(.charter(18)).foregroundStyle(look.color(done ? "mute" : "q"))
        }
    }
}
