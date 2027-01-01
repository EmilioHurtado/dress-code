import UIKit

/// Half a bow tie, tucked behind the right edge. It sits in the margin, so it never covers a word. Drag it up or down.
final class Tie: UIControl {
    private let wing = CAShapeLayer(), knot = CAShapeLayer()

    override init(frame: CGRect) {
        super.init(frame: frame)
        for part in [wing, knot] {
            part.shadowColor = UIColor.black.cgColor
            part.shadowOpacity = 0.28
            part.shadowRadius = 3
            part.shadowOffset = CGSize(width: -1, height: 1.5)
            layer.addSublayer(part)
        }
        isAccessibilityElement = true
        accessibilityTraits = .button
        accessibilityLabel = "Change the theme"
    }

    required init?(coder: NSCoder) { fatalError() }

    override func layoutSubviews() {
        super.layoutSubviews()
        let w = bounds.width, c = bounds.midY
        let shape = UIBezierPath()
        shape.move(to: CGPoint(x: w, y: c - 5))
        shape.addCurve(to: CGPoint(x: w - 15, y: c - 13), controlPoint1: CGPoint(x: w - 5, y: c - 7), controlPoint2: CGPoint(x: w - 11, y: c - 13))
        shape.addCurve(to: CGPoint(x: w - 15, y: c + 13), controlPoint1: CGPoint(x: w - 20, y: c - 12), controlPoint2: CGPoint(x: w - 20, y: c + 12))
        shape.addCurve(to: CGPoint(x: w, y: c + 5), controlPoint1: CGPoint(x: w - 11, y: c + 13), controlPoint2: CGPoint(x: w - 5, y: c + 7))
        shape.close()
        wing.path = shape.cgPath
        knot.path = UIBezierPath(roundedRect: CGRect(x: w - 4.5, y: c - 7, width: 12, height: 14), cornerRadius: 3.5).cgPath
        clipsToBounds = true
    }

    override func tintColorDidChange() {
        super.tintColorDidChange()
        wing.fillColor = tintColor.withAlphaComponent(0.92).cgColor
        knot.fillColor = tintColor.cgColor
    }

    override var isHighlighted: Bool {
        didSet { UIView.animate(withDuration: 0.15) { self.transform = self.isHighlighted ? CGAffineTransform(translationX: -4, y: 0) : .identity } }
    }
}

/// What you see when the page can't be reached.
final class Trouble: UIStackView {
    var again: () -> Void = {}
    private let words = UILabel(), button = UIButton(type: .system)

    override init(frame: CGRect) {
        super.init(frame: frame)
        axis = .vertical
        spacing = 14
        isHidden = true
        words.text = "The page didn’t load. Check your connection, then try again."
        words.numberOfLines = 0
        words.textAlignment = .center
        words.font = UIFont(name: "Charter-Roman", size: 19) ?? .preferredFont(forTextStyle: .title3)
        button.setTitle("Try again", for: .normal)
        button.titleLabel?.font = UIFont(name: "Charter-Bold", size: 19) ?? .preferredFont(forTextStyle: .headline)
        button.addAction(UIAction { [weak self] _ in self?.again() }, for: .touchUpInside)
        addArrangedSubview(words)
        addArrangedSubview(button)
    }

    required init(coder: NSCoder) { fatalError() }

    func wear(_ look: Look) {
        words.textColor = look.ui("a")
        button.setTitleColor(look.ui("head"), for: .normal)
    }
}
