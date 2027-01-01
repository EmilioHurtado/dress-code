import SwiftUI

/// Swipe through the themes. The room takes on the color of the one in front of you.
struct FittingRoom: View {
    @ObservedObject var wardrobe: Wardrobe
    @State private var at: String?
    @State private var more = false

    private var look: Look { wardrobe.looks.first { $0.id == at } ?? wardrobe.looks[0] }

    var body: some View {
        GeometryReader { room in
            let tall = max(240, room.size.height - 292), wide = min(tall * 390 / 754, room.size.width - 84)
            VStack(spacing: 0) {
                top
                ScrollView(.horizontal) {
                    LazyHStack(spacing: 18) {
                        ForEach(wardrobe.looks) { item in
                            Image(uiImage: UIImage(named: "big-\(item.id).jpg") ?? UIImage())
                                .resizable().aspectRatio(390 / 754, contentMode: .fit)
                                .frame(width: wide)
                                .clipShape(RoundedRectangle(cornerRadius: 26, style: .continuous))
                                .shadow(color: .black.opacity(0.28), radius: 18, y: 12)
                                .scrollTransition { card, place in card.scaleEffect(place.isIdentity ? 1 : 0.93) }
                                .accessibilityLabel("\(item.name). \(item.line)")
                                .id(item.id)
                        }
                    }
                    .scrollTargetLayout()
                    .frame(maxHeight: .infinity)
                }
                .scrollIndicators(.hidden)
                .scrollClipDisabled()
                .scrollTargetBehavior(.viewAligned)
                .scrollPosition(id: $at, anchor: .center)
                .contentMargins(.horizontal, (room.size.width - wide) / 2, for: .scrollContent)
                .padding(.vertical, 10)
                words
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
        .background(look.wall.ignoresSafeArea())
        .animation(.easeInOut(duration: 0.4), value: look)
        .environment(\.colorScheme, look.dark ? .dark : .light)
        .preferredColorScheme(look.dark ? .dark : .light)
        .tint(look.color("head"))
        .sheet(isPresented: $more) { More(wardrobe: wardrobe, front: look, pick: { at = $0.id; more = false }) }
        .onAppear { at = wardrobe.look.id }
        .sensoryFeedback(.selection, trigger: at)
    }

    private var top: some View {
        HStack(alignment: .firstTextBaseline) {
            Text("Dress Code").font(.charter(24, bold: true, relativeTo: .title2)).foregroundStyle(look.color("q"))
            Spacer()
            Button("See all") { more = true }.font(.charter(18)).foregroundStyle(look.color("a"))
        }
        .padding(.horizontal, 24)
        .padding(.top, 10)
    }

    private var words: some View {
        VStack(spacing: 6) {
            Text(look.name).font(.charter(28, bold: true, relativeTo: .title)).foregroundStyle(look.color("q"))
            Text(look.line).font(.charter(17)).foregroundStyle(look.color("a"))
                .multilineTextAlignment(.center).lineLimit(2, reservesSpace: true).minimumScaleFactor(0.85)
            act.padding(.top, 10)
        }
        .padding(.horizontal, 26)
        .padding(.bottom, 12)
        .frame(height: 210, alignment: .top)
    }

    /// One tap and you are in your chat, wearing it.
    private var act: some View {
        VStack(spacing: 14) {
            big("Wear it on Claude") { go(.claude) }
            Button { go(.chatgpt) } label: { Text("or on ChatGPT").underline().padding(.horizontal, 20).contentShape(Rectangle()) }
                .font(.charter(18)).foregroundStyle(look.color("a")).buttonStyle(.plain)
        }
    }

    private func go(_ site: Site) { wardrobe.wear(look); wardrobe.enter(site) }

    private func big(_ text: String, _ go: @escaping () -> Void) -> some View {
        Button(action: go) {
            Text(text).font(.charter(19, bold: true)).lineLimit(1).minimumScaleFactor(0.7)
                .frame(maxWidth: .infinity).padding(.vertical, 14)
                .foregroundStyle(look.wall).background(look.color("q"), in: RoundedRectangle(cornerRadius: 10, style: .continuous))
        }
        .buttonStyle(.plain)
    }
}
