import AppKit
import WebKit
import Foundation

// A local-only AppKit host for the existing D3PB bridge and editor.
@available(macOS 12.0, *)
final class Desktop: NSObject, NSApplicationDelegate, NSWindowDelegate, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler, WKDownloadDelegate {
    private var window: NSWindow!
    private var web: WKWebView!
    private var bridge: Process?
    private var logHandle: FileHandle?
    private var session: URLSession!
    private var loaded = false
    private var quitting = false
    private let origin = URL(string: "http://127.0.0.1:8766/")!
    private var downloads: [ObjectIdentifier: WKDownload] = [:]
    private var menuGroups: [[String: Any]] = []

    func applicationDidFinishLaunching(_ notification: Notification) {
        NSApp.setActivationPolicy(.regular)
        installMenus([])
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        config.userContentController.add(self, name: "d3pbNative")
        config.preferences.javaScriptCanOpenWindowsAutomatically = false
        web = WKWebView(frame: .zero, configuration: config)
        web.navigationDelegate = self
        web.uiDelegate = self
        let frame = (NSScreen.main ?? NSScreen.screens.first)?.visibleFrame ?? NSRect(x: 0, y: 0, width: 1100, height: 700)
        window = NSWindow(contentRect: frame, styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        window.title = "D3 Project Builder"
        window.isReleasedWhenClosed = false
        window.minSize = NSSize(width: 720, height: 420)
        window.contentView = web
        window.delegate = self
        window.setFrame(frame, display: true)
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        let c = URLSessionConfiguration.ephemeral
        c.connectionProxyDictionary = [:]
        c.timeoutIntervalForRequest = 1.0
        c.timeoutIntervalForResource = 2.0
        session = URLSession(configuration: c)
        do { try startBridge(); waitForBridge(0) }
        catch { startupError(error.localizedDescription) }
    }

    private func local(_ url: URL?) -> Bool {
        guard let u = url else { return false }
        return u.scheme == "http" && u.host == "127.0.0.1" && u.port == 8766 && u.user == nil && u.password == nil
    }
    private func startBridge() throws {
        guard let res = Bundle.main.resourceURL else { throw problem("Resources directory missing") }
        let script = res.appendingPathComponent("bridge.py")
        let seed = res.appendingPathComponent("D3_Project_Builder.html")
        let fm = FileManager.default
        guard fm.isReadableFile(atPath: script.path), fm.isReadableFile(atPath: seed.path) else { throw problem("Bridge or editor seed missing") }
        var paths = ["/Library/Frameworks/Python.framework/Versions/Current/bin/python3", "/opt/homebrew/bin/python3", "/usr/local/bin/python3"]
        if let versions = try? fm.contentsOfDirectory(atPath: "/Library/Frameworks/Python.framework/Versions") {
            for version in versions.sorted(by: { $0.compare($1, options: .numeric) == .orderedDescending }) where version.first?.isNumber == true {
                paths.append("/Library/Frameworks/Python.framework/Versions/\(version)/bin/python3")
            }
        }
        paths.append("/usr/bin/python3")
        guard let python = paths.first(where: { fm.isExecutableFile(atPath: $0) }) else { throw problem("Python 3 not found. Keep the Python used by the existing D3PB installation.") }
        // Never attach to a different process or kill an unknown listener.
        let check = Process(); check.executableURL = URL(fileURLWithPath: "/usr/sbin/lsof")
        check.arguments = ["-nP", "-iTCP:8766", "-sTCP:LISTEN", "-t"]
        let pipe = Pipe(); check.standardOutput = pipe; check.standardError = FileHandle.nullDevice
        try check.run(); let data = pipe.fileHandleForReading.readDataToEndOfFile(); check.waitUntilExit()
        if !data.isEmpty { throw problem("Port 8766 is already in use. Quit the old D3PB app/bridge before opening this one.") }
        let support = fm.homeDirectoryForCurrentUser.appendingPathComponent("Library/Application Support/D3 Project Builder", isDirectory: true)
        try fm.createDirectory(at: support, withIntermediateDirectories: true)
        let log = support.appendingPathComponent("Desktop bridge.log")
        if !fm.fileExists(atPath: log.path) { _ = fm.createFile(atPath: log.path, contents: nil, attributes: [.posixPermissions: 0o600]) }
        let handle = try FileHandle(forWritingTo: log); try handle.truncate(atOffset: 0); logHandle = handle
        let p = Process()
        p.executableURL = URL(fileURLWithPath: python)
        p.arguments = [script.path, "--seed", seed.path, "--port", "8766", "--no-browser"]
        p.currentDirectoryURL = res
        var env = ProcessInfo.processInfo.environment
        env["PATH"] = "/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin:" + (env["PATH"] ?? "")
        env["PYTHONUNBUFFERED"] = "1"
        p.environment = env; p.standardOutput = handle; p.standardError = handle
        try p.run(); bridge = p
    }
    private func waitForBridge(_ attempt: Int) {
        guard bridge?.isRunning == true else { startupError("Python Bridge exited. See Desktop bridge.log in Application Support."); return }
        guard attempt < 50 else { startupError("Python Bridge did not become ready. See Desktop bridge.log."); return }
        session.dataTask(with: origin.appendingPathComponent("bridge/info")) { [weak self] data, response, _ in
            DispatchQueue.main.async {
                guard let self = self, !self.quitting else { return }
                if self.bridge?.isRunning == true, (response as? HTTPURLResponse)?.statusCode == 200,
                   let data = data, let obj = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any],
                   let token = obj["token"] as? String, !token.isEmpty {
                    self.web.load(URLRequest(url: self.origin)); return
                }
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) { self.waitForBridge(attempt + 1) }
            }
        }.resume()
    }
    private func problem(_ msg: String) -> NSError { NSError(domain: "D3PBDesktop", code: 1, userInfo: [NSLocalizedDescriptionKey: msg]) }
    private func startupError(_ msg: String) {
        let a = NSAlert(); a.alertStyle = .critical; a.messageText = "D3 Project Builder"; a.informativeText = msg; a.addButton(withTitle: "Quit")
        a.beginSheetModal(for: window) { _ in NSApp.terminate(nil) }
    }
    private func addTop(_ main: NSMenu, _ title: String, _ submenu: NSMenu) {
        let top = NSMenuItem(title: title, action: nil, keyEquivalent: ""); top.submenu = submenu; main.addItem(top)
    }
    private func installMenus(_ groups: [[String: Any]]) {
        let main = NSMenu(); let app = NSMenu(title: "D3 Project Builder")
        app.addItem(withTitle: "About D3 Project Builder", action: #selector(NSApplication.orderFrontStandardAboutPanel(_:)), keyEquivalent: "")
        app.addItem(.separator()); app.addItem(withTitle: "Hide D3 Project Builder", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
        app.addItem(.separator()); app.addItem(withTitle: "Quit D3 Project Builder", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        addTop(main, "D3 Project Builder", app)
        var hasEdit = false
        for group in groups {
            guard let title = group["title"] as? String, let items = group["items"] as? [[String: Any]], !title.isEmpty else { continue }
            let menu = NSMenu(title: title); menu.autoenablesItems = false
            for item in items {
                guard let name = item["title"] as? String, let id = item["id"] as? String, !name.isEmpty else { continue }
                let m = NSMenuItem(title: name, action: #selector(runCommand(_:)), keyEquivalent: "")
                m.target = self; m.representedObject = id; menu.addItem(m)
            }
            if title == "Edit" { hasEdit = true; addClipboard(menu) }
            addTop(main, title, menu)
        }
        if !hasEdit { let edit = NSMenu(title: "Edit"); addClipboard(edit); addTop(main, "Edit", edit) }
        let wm = NSMenu(title: "Window")
        wm.addItem(withTitle: "Minimize", action: #selector(NSWindow.performMiniaturize(_:)), keyEquivalent: "m")
        let fit = NSMenuItem(title: "Fit to Desktop", action: #selector(fitDesktop(_:)), keyEquivalent: ""); fit.target = self; wm.addItem(fit)
        addTop(main, "Window", wm); NSApp.windowsMenu = wm; NSApp.mainMenu = main
    }
    private func addClipboard(_ menu: NSMenu) {
        menu.addItem(.separator())
        for (title, selector, shortcut) in [("Cut", "cut:", "x"), ("Copy", "copy:", "c"), ("Paste", "paste:", "v"), ("Select All", "selectAll:", "a")] {
            menu.addItem(withTitle: title, action: NSSelectorFromString(selector), keyEquivalent: shortcut)
        }
    }
    @objc private func fitDesktop(_ sender: Any?) {
        if let screen = window.screen ?? NSScreen.main { window.setFrame(screen.visibleFrame, display: true, animate: true) }
    }
    @objc private func runCommand(_ sender: NSMenuItem) {
        guard loaded, !quitting, local(web.url), let id = sender.representedObject as? String,
              let data = try? JSONSerialization.data(withJSONObject: [id]), let arg = String(data: data, encoding: .utf8) else { return }
        web.evaluateJavaScript("window.d3pbNativeCommand051?.(\(arg)[0])") { _, _ in }
    }
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == "d3pbNative", message.frameInfo.isMainFrame,
              local(message.frameInfo.request.url), let body = message.body as? [String: Any],
              body["kind"] as? String == "menus", let groups = body["groups"] as? [[String: Any]], groups.count <= 20 else { return }
        var checked: [[String: Any]] = []; var seen = Set<String>()
        for g in groups {
            guard let title = g["title"] as? String, title.count <= 60, let items = g["items"] as? [[String: Any]], items.count <= 100 else { return }
            for i in items {
                guard let id = i["id"] as? String, id.count <= 80, seen.insert(id).inserted,
                      let text = i["title"] as? String, text.count <= 160 else { return }
            }
            checked.append(g)
        }
        guard !checked.isEmpty else { return }
        menuGroups = checked; installMenus(checked)
        web.evaluateJavaScript("window.d3pbNativeReady051?.()") { _, _ in }
    }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) { loaded = true }
    func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) { loaded = false; installMenus([]) }
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let url = navigationAction.request.url
        if navigationAction.shouldPerformDownload && (local(url) || url?.scheme == "blob" || url?.scheme == "data") { decisionHandler(.download); return }
        if local(url) { decisionHandler(.allow); return }
        if let url = url, ["http", "https"].contains(url.scheme ?? ""), navigationAction.navigationType == .linkActivated { NSWorkspace.shared.open(url) }
        decisionHandler(.cancel)
    }
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = navigationAction.request.url, ["http", "https"].contains(url.scheme ?? ""), !local(url) { NSWorkspace.shared.open(url) }
        return nil
    }
    func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
        let panel = NSOpenPanel(); panel.allowsMultipleSelection = parameters.allowsMultipleSelection; panel.canChooseFiles = true; panel.canChooseDirectories = parameters.allowsDirectories
        panel.beginSheetModal(for: window) { result in completionHandler(result == .OK ? panel.urls : nil) }
    }
    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let a = NSAlert(); a.messageText = message; a.addButton(withTitle: "OK")
        a.beginSheetModal(for: window) { _ in completionHandler() }
    }
    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let a = NSAlert(); a.messageText = message; a.addButton(withTitle: "Continue"); a.addButton(withTitle: "Cancel")
        a.beginSheetModal(for: window) { result in completionHandler(result == .alertFirstButtonReturn) }
    }
    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
        let a = NSAlert(); a.messageText = prompt; a.addButton(withTitle: "OK"); a.addButton(withTitle: "Cancel")
        let field = NSTextField(string: defaultText ?? ""); field.frame = NSRect(x: 0, y: 0, width: 300, height: 24); a.accessoryView = field
        a.beginSheetModal(for: window) { result in completionHandler(result == .alertFirstButtonReturn ? field.stringValue : nil) }
    }
    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) { downloads[ObjectIdentifier(download)] = download; download.delegate = self }
    func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) { downloads[ObjectIdentifier(download)] = download; download.delegate = self }
    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) {
        let panel = NSSavePanel(); panel.nameFieldStringValue = URL(fileURLWithPath: suggestedFilename).lastPathComponent; panel.canCreateDirectories = true
        panel.beginSheetModal(for: window) { result in
            guard result == .OK, let url = panel.url else { completionHandler(nil); return }
            // Avoid removing an existing file before WebKit has completed the new download.
            if FileManager.default.fileExists(atPath: url.path) { completionHandler(nil); let a = NSAlert(); a.messageText = "Choose a new filename; existing file kept."; a.beginSheetModal(for: self.window); return }
            completionHandler(url)
        }
    }
    func downloadDidFinish(_ download: WKDownload) { downloads.removeValue(forKey: ObjectIdentifier(download)) }
    func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) { downloads.removeValue(forKey: ObjectIdentifier(download)); if !quitting { let a = NSAlert(); a.messageText = "Export failed"; a.informativeText = error.localizedDescription; a.beginSheetModal(for: window) } }
    func windowShouldClose(_ sender: NSWindow) -> Bool { NSApp.terminate(nil); return false }
    func applicationShouldTerminate(_ sender: NSApplication) -> NSApplication.TerminateReply {
        if quitting { return .terminateLater }
        if !loaded || !local(web.url) { return .terminateNow }
        quitting = true
        web.callAsyncJavaScript("return await (window.d3pbNativeSave051 ? window.d3pbNativeSave051() : Promise.resolve(false));", arguments: [:], in: nil, in: .page) { result in
            DispatchQueue.main.async {
                if case .success(let value) = result, (value as? Bool) == true { NSApp.reply(toApplicationShouldTerminate: true) }
                else {
                    self.quitting = false
                    NSApp.reply(toApplicationShouldTerminate: false)
                    let a = NSAlert(); a.messageText = "Project not saved or operation active"; a.informativeText = "Close the active dialog, save the project, and try Cmd+Q again."; a.beginSheetModal(for: self.window)
                }
            }
        }
        return .terminateLater
    }
    func applicationWillTerminate(_ notification: Notification) { quitting = true; session?.invalidateAndCancel(); if bridge?.isRunning == true { bridge?.terminate() }; try? logHandle?.close() }
}

if #available(macOS 12.0, *) {
    let app = NSApplication.shared
    let delegate = Desktop()
    app.delegate = delegate
    app.run()
}
