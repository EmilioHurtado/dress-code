import UIKit

/// A picture you have opened, in the iPhone's own hands: pull it bigger with two fingers, tap twice to look closer, and pull it down to put it away.
/// It lies exactly over the picture on the page, under the page's own buttons.
final class Loupe: UIView, UIScrollViewDelegate, UIGestureRecognizerDelegate {
    var close: () -> Void = {}
    private(set) var key = ""
    private let scroll = UIScrollView(), picture = UIImageView()
    private var holes: [CGRect] = [], fit = CGSize(width: 1, height: 1), leaving = false

    override init(frame: CGRect) {
        super.init(frame: frame)
        clipsToBounds = true
        scroll.delegate = self
        scroll.showsVerticalScrollIndicator = false
        scroll.showsHorizontalScrollIndicator = false
        scroll.contentInsetAdjustmentBehavior = .never
        scroll.decelerationRate = .normal
        scroll.bouncesZoom = true
        picture.layer.minificationFilter = .trilinear // small letters stay letters when the picture is small
        picture.isAccessibilityElement = true
        picture.accessibilityTraits = .image
        scroll.addSubview(picture)
        addSubview(scroll)
        let twice = UITapGestureRecognizer(target: self, action: #selector(closer))
        twice.numberOfTapsRequired = 2
        scroll.addGestureRecognizer(twice)
        let once = UITapGestureRecognizer(target: self, action: #selector(beside))
        once.require(toFail: twice)
        scroll.addGestureRecognizer(once)
        let down = UIPanGestureRecognizer(target: self, action: #selector(pull))
        down.delegate = self
        down.maximumNumberOfTouches = 1
        addGestureRecognizer(down)
    }
    required init?(coder: NSCoder) { fatalError() }

    /// `size` is how big the page shows it. `holes` are buttons of the page that lie on top of the picture.
    func show(_ image: UIImage, key: String, name: String, size: CGSize, in area: CGRect, holes: [CGRect]) {
        let new = key != self.key
        self.key = key
        self.holes = holes.map { $0.offsetBy(dx: -area.minX, dy: -area.minY) }
        picture.accessibilityLabel = name
        frame = area
        scroll.transform = .identity
        scroll.frame = bounds
        guard new || abs(size.width - fit.width) > 1 else { middle(); return }
        scroll.minimumZoomScale = 1
        scroll.maximumZoomScale = 1
        scroll.zoomScale = 1
        fit = size
        if new { picture.image = image }
        picture.frame = CGRect(origin: .zero, size: size)
        scroll.contentSize = size
        scroll.maximumZoomScale = max(6, (picture.image?.size.width ?? 0) / max(size.width, 1))
        middle()
    }

    private func middle() {
        let wide = max(0, (scroll.bounds.width - scroll.contentSize.width) / 2), high = max(0, (scroll.bounds.height - scroll.contentSize.height) / 2)
        scroll.contentInset = UIEdgeInsets(top: high, left: wide, bottom: high, right: wide)
    }

    func viewForZooming(in scrollView: UIScrollView) -> UIView? { picture }
    func scrollViewDidZoom(_ scrollView: UIScrollView) { middle() }

    /// Twice to fill the glass, twice again to go back.
    @objc private func closer(_ tap: UITapGestureRecognizer) {
        if scroll.zoomScale > 1.05 { scroll.setZoomScale(1, animated: true); return }
        let big = min(scroll.maximumZoomScale, max(2.5, bounds.width / fit.width, bounds.height / fit.height)), at = tap.location(in: picture)
        let size = CGSize(width: scroll.bounds.width / big, height: scroll.bounds.height / big)
        scroll.zoom(to: CGRect(x: at.x - size.width / 2, y: at.y - size.height / 2, width: size.width, height: size.height), animated: true)
    }

    /// A tap beside the picture puts it away.
    @objc private func beside(_ tap: UITapGestureRecognizer) {
        guard scroll.zoomScale < 1.02, !leaving, !picture.bounds.insetBy(dx: -12, dy: -12).contains(tap.location(in: picture)) else { return }
        leaving = true
        UIView.animate(withDuration: 0.16) { self.scroll.alpha = 0 }
        close()
    }

    @objc private func pull(_ pan: UIPanGestureRecognizer) {
        let by = pan.translation(in: self)
        switch pan.state {
        case .changed:
            let far = max(0, by.y), small = 1 - min(0.25, far / 1600)
            scroll.transform = CGAffineTransform(translationX: by.x * 0.6, y: by.y > 0 ? by.y : by.y * 0.2).scaledBy(x: small, y: small)
        case .ended where by.y > 110 || pan.velocity(in: self).y > 900:
            leaving = true
            UIView.animate(withDuration: 0.22, delay: 0, options: .curveEaseIn) { self.scroll.transform = self.scroll.transform.translatedBy(x: 0, y: self.bounds.height); self.scroll.alpha = 0 }
            close()
        case .ended, .cancelled, .failed:
            UIView.animate(withDuration: 0.42, delay: 0, usingSpringWithDamping: 0.82, initialSpringVelocity: 0, options: .allowUserInteraction) { self.scroll.transform = .identity }
        default: break
        }
    }

    override func gestureRecognizerShouldBegin(_ one: UIGestureRecognizer) -> Bool {
        guard let pan = one as? UIPanGestureRecognizer, pan.view === self else { return true }
        let v = pan.velocity(in: self)
        return scroll.zoomScale < 1.02 && !leaving && v.y > abs(v.x)
    }
    func gestureRecognizer(_ one: UIGestureRecognizer, shouldRecognizeSimultaneouslyWith other: UIGestureRecognizer) -> Bool { other.view === scroll }

    override func point(inside point: CGPoint, with event: UIEvent?) -> Bool {
        bounds.contains(point) && !(scroll.zoomScale < 1.02 && holes.contains { $0.insetBy(dx: -6, dy: -6).contains(point) })
    }
}
