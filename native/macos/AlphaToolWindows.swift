// AppKit host for same-origin detachable Alpha editor surfaces.
@available(macOS 12.0, *)
final class AlphaToolWindows: NSObject, NSWindowDelegate, WKNavigationDelegate, WKUIDelegate {
    private final class Entry {
        let window: NSWindow
        let web: WKWebView
        var id: String?
        init(window: NSWindow, web: WKWebView) { self.window = window; self.web = web }
    }
    private var entries: [ObjectIdentifier: Entry] = [:]
    private weak var mainWeb: WKWebView?
    private let marker = "about:blank#d3pb-alpha-tool"
    private let storageKey = "D3PBAlphaNativeToolFrames"
    private var adjusting = false

    override init() {
        super.init()
        NotificationCenter.default.addObserver(self, selector: #selector(screensChanged), name: NSApplication.didChangeScreenParametersNotification, object: nil)
    }
    deinit { NotificationCenter.default.removeObserver(self) }

    func create(_ parent: WKWebView, configuration: WKWebViewConfiguration, action: WKNavigationAction, features: WKWindowFeatures) -> WKWebView? {
        let destination = action.request.url?.absoluteString ?? ""
        guard [marker, "about:blank", ""].contains(destination), parent.url?.host == "127.0.0.1" else { return nil }
        mainWeb = parent
        let child = WKWebView(frame: .zero, configuration: configuration)
        child.navigationDelegate = self
        child.uiDelegate = self
        let visible = (parent.window?.screen ?? NSScreen.main ?? NSScreen.screens.first)?.visibleFrame ?? NSRect(x: 0, y: 0, width: 1100, height: 700)
        let w = min(visible.width, max(280, CGFloat(features.width?.doubleValue ?? 620)))
        let h = min(visible.height, max(180, CGFloat(features.height?.doubleValue ?? 540)))
        let frame = NSRect(x: visible.midX - w / 2, y: visible.midY - h / 2, width: w, height: h)
        let panel = NSWindow(contentRect: frame, styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        panel.title = "D3 Project Builder Alpha"
        panel.isReleasedWhenClosed = false
        panel.minSize = NSSize(width: 280, height: 160)
        panel.contentView = child
        panel.delegate = self
        entries[ObjectIdentifier(child)] = Entry(window: panel, web: child)
        panel.makeKeyAndOrderFront(nil)
        return child
    }
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let url = navigationAction.request.url?.absoluteString ?? ""
        decisionHandler(url == marker || url == "about:blank" ? .allow : .cancel)
    }
    func webViewDidClose(_ webView: WKWebView) { close(webView) }
    private func close(_ webView: WKWebView) {
        guard let entry = entries[ObjectIdentifier(webView)] else { return }
        save(entry)
        entries.removeValue(forKey: ObjectIdentifier(webView))
        entry.window.delegate = nil
        entry.window.close()
    }
    func windowShouldClose(_ sender: NSWindow) -> Bool {
        guard let entry = entries.values.first(where: { $0.window === sender }) else { return true }
        if entry.id == nil { entries.removeValue(forKey: ObjectIdentifier(entry.web)); return true }
        mainWeb?.window?.makeKeyAndOrderFront(nil)
        entry.web.evaluateJavaScript("window.alphaRequestClose?.()") { [weak self, weak web = entry.web] value, error in
            if error != nil || (value as? Bool) != true, let web = web { self?.close(web) }
        }
        return false
    }
    private func screenID(_ screen: NSScreen?) -> String? {
        (screen?.deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? NSNumber)?.stringValue
    }
    private func frameData(_ entry: Entry) -> [String: Any] {
        let frame = entry.window.frame
        return ["x": frame.origin.x, "y": frame.origin.y, "width": frame.width, "height": frame.height,
                "screenId": screenID(entry.window.screen) ?? "", "minimized": entry.window.isMiniaturized]
    }
    private func rect(_ value: [String: Any]?) -> NSRect? {
        guard let v = value, let x = v["x"] as? NSNumber, let y = v["y"] as? NSNumber,
              let w = v["width"] as? NSNumber, let h = v["height"] as? NSNumber,
              [x, y, w, h].allSatisfy({ $0.doubleValue.isFinite }), w.doubleValue > 0, h.doubleValue > 0 else { return nil }
        return NSRect(x: x.doubleValue, y: y.doubleValue, width: w.doubleValue, height: h.doubleValue)
    }
    private func usableFrame(_ requested: NSRect, preferred: String?) -> NSRect {
        let screens = NSScreen.screens
        let target = screens.first(where: { screenID($0) == preferred }) ?? screens.max(by: { a, b in
            let aa = a.visibleFrame.intersection(requested), bb = b.visibleFrame.intersection(requested)
            return aa.width * aa.height < bb.width * bb.height
        }).flatMap { $0.visibleFrame.intersects(requested) ? $0 : nil } ?? mainWeb?.window?.screen ?? NSScreen.main ?? screens.first
        guard let visible = target?.visibleFrame else { return requested }
        let width = min(visible.width, max(280, requested.width)), height = min(visible.height, max(180, requested.height))
        return NSRect(x: max(visible.minX, min(visible.maxX - width, requested.minX)), y: max(visible.minY, min(visible.maxY - height, requested.minY)), width: width, height: height)
    }
    private func save(_ entry: Entry, notify: Bool = true) {
        guard let id = entry.id, !adjusting else { return }
        let data = frameData(entry)
        var saved = UserDefaults.standard.dictionary(forKey: storageKey) ?? [:]
        saved[id] = data
        UserDefaults.standard.set(saved, forKey: storageKey)
        if notify, let encoded = try? JSONSerialization.data(withJSONObject: [id, data]), let json = String(data: encoded, encoding: .utf8) {
            mainWeb?.evaluateJavaScript("window.alphaDetached?.nativeGeometry(...\(json))", completionHandler: nil)
        }
    }
    func handle(_ message: WKScriptMessage) -> Bool {
        guard message.name == "d3pbNative", message.frameInfo.isMainFrame,
              let view = message.webView, let entry = entries[ObjectIdentifier(view)],
              let body = message.body as? [String: Any], let kind = body["kind"] as? String else { return false }
        switch kind {
        case "alphaToolConfigure":
            guard let id = body["id"] as? String, !id.isEmpty, id.count <= 400, entry.id == nil || entry.id == id else { return true }
            entry.id = id
            if let title = body["title"] as? String, !title.isEmpty { entry.window.title = String(title.prefix(180)) }
            let saved = (body["frame"] as? [String: Any]) ?? (UserDefaults.standard.dictionary(forKey: storageKey)?[id] as? [String: Any])
            if let frame = rect(saved) {
                adjusting = true
                entry.window.setFrame(usableFrame(frame, preferred: saved?["screenId"] as? String), display: true)
                adjusting = false
            }
            entry.window.level = body["pinned"] as? Bool == true ? .floating : .normal
            if body["minimized"] as? Bool == true { entry.window.miniaturize(nil) }
            else if entry.window.isMiniaturized { entry.window.deminiaturize(nil) }
            save(entry)
        case "alphaToolPin":
            entry.window.level = body["pinned"] as? Bool == true ? .floating : .normal
        case "alphaToolVisibility":
            if body["visible"] as? Bool == true { if !entry.window.isMiniaturized { entry.window.orderFront(nil) } }
            else { entry.window.orderOut(nil) }
        case "alphaToolMainFocus":
            mainWeb?.window?.makeKeyAndOrderFront(nil)
        case "alphaToolFocus":
            if entry.window.isMiniaturized { entry.window.deminiaturize(nil) }
            entry.window.makeKeyAndOrderFront(nil)
        case "alphaToolMinimize":
            if body["minimized"] as? Bool == true { entry.window.miniaturize(nil) }
            else if entry.window.isMiniaturized { entry.window.deminiaturize(nil) }
        default: break
        }
        return true
    }
    func windowDidMove(_ notification: Notification) { changed(notification) }
    func windowDidResize(_ notification: Notification) { changed(notification) }
    func windowDidMiniaturize(_ notification: Notification) { changed(notification) }
    func windowDidDeminiaturize(_ notification: Notification) { changed(notification) }
    func windowDidChangeScreen(_ notification: Notification) { changed(notification) }
    private func changed(_ notification: Notification) {
        guard let window = notification.object as? NSWindow, let entry = entries.values.first(where: { $0.window === window }) else { return }
        save(entry)
    }
    @objc private func screensChanged() {
        for entry in entries.values {
            let frame = usableFrame(entry.window.frame, preferred: screenID(entry.window.screen))
            adjusting = true; entry.window.setFrame(frame, display: true); adjusting = false
            save(entry)
        }
    }
}
