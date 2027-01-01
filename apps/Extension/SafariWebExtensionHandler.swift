import SafariServices

/// Answers the add-on when it asks which theme is on, and writes it down when you pick one in Safari's menu.
final class SafariWebExtensionHandler: NSObject, NSExtensionRequestHandling {
    func beginRequest(with context: NSExtensionContext) {
        let asked = (context.inputItems.first as? NSExtensionItem)?.userInfo?[SFExtensionMessageKey] as? [String: Any]
        if let id = asked?["wear"] as? String, id == "off" || Look.all.contains(where: { $0.id == id }) { Note.look = id }
        if let still = asked?["still"] as? Bool { Note.still = still }
        if !Note.met { Note.met = true }
        let answer = NSExtensionItem()
        answer.userInfo = [SFExtensionMessageKey: ["look": Note.look, "still": Note.still]]
        context.completeRequest(returningItems: [answer])
    }
}
