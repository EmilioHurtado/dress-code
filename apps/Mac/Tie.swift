import AppKit
import SwiftUI

/// Half a bow tie, tucked behind the right edge. Click it for the themes, drag it up or down.
final class Tie: NSView {
    var open: () -> Void = {}, moved: (Double) -> Void = { _ in }
    var color = NSColor.systemBrown { didSet { needsDisplay = true } }
    private var over = false { didSet { if over != oldValue { needsDisplay = true } } }
    private var from: CGFloat?, dragged = false

    override var isFlipped: Bool { true }
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }
    override var mouseDownCanMoveWindow: Bool { false }

    override init(frame: NSRect) {
        super.init(frame: frame)
        toolTip = "Change the theme"
        setAccessibilityElement(true)
        setAccessibilityRole(.button)
        setAccessibilityLabel("Change the theme")
    }
    required init?(coder: NSCoder) { fatalError() }
    override func accessibilityPerformPress() -> Bool { open(); return true }

    override func updateTrackingAreas() {
        super.updateTrackingAreas()
        trackingAreas.forEach(removeTrackingArea)
        addTrackingArea(NSTrackingArea(rect: bounds, options: [.mouseEnteredAndExited, .activeInActiveApp, .cursorUpdate], owner: self))
    }
    override func cursorUpdate(with event: NSEvent) { NSCursor.pointingHand.set() }
    override func mouseEntered(with event: NSEvent) { over = true }
    override func mouseExited(with event: NSEvent) { over = false }
    override func mouseDown(with event: NSEvent) { from = event.locationInWindow.y; dragged = false }
    override func mouseDragged(with event: NSEvent) {
        guard let from, let all = superview, dragged || abs(event.locationInWindow.y - from) > 4 else { return }
        dragged = true
        moved(Double(all.bounds.height - all.convert(event.locationInWindow, from: nil).y))
    }
    override func mouseUp(with event: NSEvent) { if !dragged { open() }; from = nil }

    override func draw(_ dirty: NSRect) {
        let w = bounds.width + (over ? -3 : 0), c = bounds.midY
        let shade = NSShadow(); shade.shadowColor = .black.withAlphaComponent(0.28); shade.shadowBlurRadius = 3; shade.shadowOffset = NSSize(width: -1, height: -1.5); shade.set()
        let wing = NSBezierPath()
        wing.move(to: NSPoint(x: w, y: c - 5))
        wing.curve(to: NSPoint(x: w - 15, y: c - 13), controlPoint1: NSPoint(x: w - 5, y: c - 7), controlPoint2: NSPoint(x: w - 11, y: c - 13))
        wing.curve(to: NSPoint(x: w - 15, y: c + 13), controlPoint1: NSPoint(x: w - 20, y: c - 12), controlPoint2: NSPoint(x: w - 20, y: c + 12))
        wing.curve(to: NSPoint(x: w, y: c + 5), controlPoint1: NSPoint(x: w - 11, y: c + 13), controlPoint2: NSPoint(x: w - 5, y: c + 7))
        wing.close()
        color.withAlphaComponent(0.92).setFill(); wing.fill()
        color.setFill(); NSBezierPath(roundedRect: NSRect(x: w - 4.5, y: c - 7, width: 12, height: 14), xRadius: 3.5, yRadius: 3.5).fill()
    }
}

/// Every theme, as it looks on a page. Click one and it is on.
struct Rail: View {
    @ObservedObject var closet: Closet
    let go: (Place) -> Void
    private var look: Look { closet.look }
    private func type(_ size: CGFloat, bold: Bool = false) -> Font { .custom(bold ? "Charter-Bold" : "Charter-Roman", size: size) }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                HStack(spacing: 18) {
                    ForEach(Place.allCases, id: \.self) { place in
                        Button { go(place) } label: {
                            VStack(alignment: .leading, spacing: 4) { Text(place.name).font(type(18, bold: closet.place == place)); Rectangle().frame(height: 2).foregroundStyle(closet.place == place ? look.color("head") : .clear) }.fixedSize()
                        }.buttonStyle(.plain).focusable(false)
                    }
                    Spacer()
                    Toggle("Animations", isOn: $closet.moves).toggleStyle(.switch).controlSize(.mini).tint(look.color("mark")).font(type(14))
                }
                LazyVGrid(columns: [GridItem(.flexible(), spacing: 14), GridItem(.flexible())], spacing: 16) {
                    ForEach(closet.looks) { each in
                        Button { withAnimation(.easeOut(duration: 0.2)) { closet.wear(each) } } label: {
                            VStack(alignment: .leading, spacing: 6) {
                                picture(each).aspectRatio(1200 / 630, contentMode: .fit).clipShape(RoundedRectangle(cornerRadius: 7, style: .continuous))
                                Text(each.name).font(type(14, bold: each.id == closet.on)).lineLimit(1)
                                Rectangle().frame(width: 26, height: 2).foregroundStyle(each.id == closet.on ? look.color("head") : .clear)
                            }
                        }.buttonStyle(.plain).focusable(false).help(each.line)
                    }
                }
                Text(look.line).font(type(14)).fixedSize(horizontal: false, vertical: true)
                if let source = look.source.first, let title = source.title { Text([title, source.artist, source.year].compactMap { $0 }.joined(separator: ", ")).font(type(12.5)).foregroundStyle(look.color("mute")).fixedSize(horizontal: false, vertical: true) }
                if let cause = look.cause, let name = cause.name, let link = cause.link.flatMap(URL.init) { Link("This one points to \(name)", destination: link).font(type(13)).foregroundStyle(look.color("head")) }
                Link("Make your own theme", destination: URL(string: "https://github.com/EmilioHurtado/dress-code")!).font(type(13)).foregroundStyle(look.color("head"))
            }
            .padding(22)
        }
        .foregroundStyle(look.color("a"))
        .frame(width: 430, height: 600)
        .background(look.color("page"))
    }

    private func picture(_ each: Look) -> some View {
        let image = Bundle.main.url(forResource: "wide-\(each.id)", withExtension: "jpg").flatMap { NSImage(contentsOf: $0) }
        return Group { if let image { Image(nsImage: image).resizable() } else { each.color("page") } }
    }
}
