// Evoframe Wallpaper: plays one of your own Evoframe runs behind the desktop icons.
// It lives in the menu bar, needs no network and makes no model calls. The page it shows
// is the offline player in wallpaper mode, with the chosen run put in its replay slot.
import AppKit
import ServiceManagement
import UniformTypeIdentifiers
import WebKit

struct Failure: LocalizedError {
    let errorDescription: String?
    init(_ message: String) { errorDescription = message }
}

final class WallpaperWindow: NSWindow {
    override var canBecomeKey: Bool { false }
    override var canBecomeMain: Bool { false }
}

@MainActor
final class AppDelegate: NSObject, NSApplicationDelegate, WKNavigationDelegate, NSMenuDelegate {
    private var windows: [NSWindow] = []
    private var views: [WKWebView] = []
    private var statusItem: NSStatusItem!
    private let defaults = UserDefaults.standard
    private var asleep = false
    private let marker = "<!--EVOFRAME_REPLAY-->"
    private let savedOpen = "<script type=\"application/json\" id=\"savedRun\">"

    func applicationDidFinishLaunching(_ notification: Notification) {
        statusItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
        if let image = NSImage(systemSymbolName: "sparkles", accessibilityDescription: "Evoframe Wallpaper") {
            image.isTemplate = true
            statusItem.button?.image = image
        } else {
            statusItem.button?.title = "Evoframe"
        }
        let menu = NSMenu()
        menu.delegate = self
        statusItem.menu = menu

        NotificationCenter.default.addObserver(self, selector: #selector(screensChanged(_:)),
            name: NSApplication.didChangeScreenParametersNotification, object: nil)
        // Stop drawing while nobody can see the desktop.
        let workspace = NSWorkspace.shared.notificationCenter
        for name in [NSWorkspace.screensDidSleepNotification, NSWorkspace.willSleepNotification, NSWorkspace.sessionDidResignActiveNotification] {
            workspace.addObserver(self, selector: #selector(goToSleep(_:)), name: name, object: nil)
        }
        for name in [NSWorkspace.screensDidWakeNotification, NSWorkspace.didWakeNotification, NSWorkspace.sessionDidBecomeActiveNotification] {
            workspace.addObserver(self, selector: #selector(wakeUp(_:)), name: name, object: nil)
        }
        let system = DistributedNotificationCenter.default()
        for name in ["com.apple.screenIsLocked", "com.apple.screensaver.didstart"] {
            system.addObserver(self, selector: #selector(goToSleep(_:)), name: Notification.Name(name), object: nil)
        }
        for name in ["com.apple.screenIsUnlocked", "com.apple.screensaver.didstop"] {
            system.addObserver(self, selector: #selector(wakeUp(_:)), name: Notification.Name(name), object: nil)
        }
        show()
    }

    // MARK: The page

    private var supportFolder: URL {
        FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("Evoframe Wallpaper", isDirectory: true)
    }

    private var chosenRun: URL? {
        defaults.string(forKey: "run").map { URL(fileURLWithPath: $0) }
    }

    /// Reads the run from a Replay.json or a saved Watch.html and checks that it is JSON.
    private func runPayload(_ url: URL) throws -> (json: String, title: String, deep: Bool) {
        let text = try String(contentsOf: url, encoding: .utf8)
        var json = text
        if let open = text.range(of: savedOpen),
           let close = text.range(of: "</script>", range: open.upperBound..<text.endIndex) {
            json = String(text[open.upperBound..<close.lowerBound])
        } else if text.trimmingCharacters(in: .whitespacesAndNewlines).hasPrefix("<") {
            throw Failure("This page holds no saved run. Choose a Replay.json or a Watch.html saved by Evoframe.")
        }
        guard let data = json.data(using: .utf8),
              let object = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              object["spec"] != nil || object["format"] != nil else {
            throw Failure("This file is not an Evoframe run.")
        }
        let spec = object["spec"] as? [String: Any]
        let title = spec?["title"] as? String ?? url.deletingPathExtension().lastPathComponent
        // The 3D wallpaper draws single runs of the island, the alpine valley and Glowwood so far.
        let deep = object["lanes"] == nil && ["island", "wild", "alien"].contains(spec?["world"] as? String ?? "")
        // Keep the run inert inside its script element, as the saved movies do.
        return (json.replacingOccurrences(of: "<", with: "\\u003c"), title, deep)
    }

    private func buildPage() throws -> URL {
        // The 3D wallpaper where it was built and can draw the run, else the canvas player.
        let run = try chosenRun.map(runPayload)
        let deep = Bundle.main.url(forResource: "wallpaper-3d", withExtension: "html")
        let flat = Bundle.main.url(forResource: "wallpaper", withExtension: "html")
        guard let template = (run?.deep ?? true) ? (deep ?? flat) : flat else {
            throw Failure("The app is missing its player. Build it again with mac/build.sh.")
        }
        var html = try String(contentsOf: template, encoding: .utf8)
        guard let slot = html.range(of: marker) else {
            throw Failure("The bundled player is out of date. Build the app again with mac/build.sh.")
        }
        if let run {
            html.replaceSubrange(slot, with: savedOpen + run.json + "</script>")
        }
        // The page may not reach the network, as with a saved movie.
        if let head = html.range(of: "<head>") {
            html.replaceSubrange(head, with: "<head><meta http-equiv=\"Content-Security-Policy\" content=\"connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'\">")
        }
        try FileManager.default.createDirectory(at: supportFolder, withIntermediateDirectories: true)
        let page = supportFolder.appendingPathComponent("current.html")
        try html.write(to: page, atomically: true, encoding: .utf8)
        return page
    }

    // MARK: The windows

    private func show() {
        for window in windows { window.orderOut(nil) }
        windows = []
        views = []
        let page: URL
        do {
            page = try buildPage()
        } catch {
            if chosenRun != nil {
                defaults.removeObject(forKey: "run")
                report(error)
                show()
            } else {
                report(error)
            }
            return
        }
        let screens = defaults.bool(forKey: "allDisplays") ? NSScreen.screens : Array(NSScreen.screens.prefix(1))
        for screen in screens {
            let window = WallpaperWindow(contentRect: screen.frame, styleMask: .borderless, backing: .buffered, defer: false)
            // Above the system wallpaper and below the desktop icons, on every Space.
            window.level = NSWindow.Level(rawValue: Int(CGWindowLevelForKey(.desktopWindow)))
            window.collectionBehavior = [.canJoinAllSpaces, .stationary, .ignoresCycle, .fullScreenNone]
            window.ignoresMouseEvents = true
            window.isOpaque = true
            window.hasShadow = false
            window.backgroundColor = .black
            window.isReleasedWhenClosed = false
            let view = WKWebView(frame: NSRect(origin: .zero, size: screen.frame.size), configuration: WKWebViewConfiguration())
            view.autoresizingMask = [.width, .height]
            view.navigationDelegate = self
            window.contentView = view
            window.setFrame(screen.frame, display: false)
            view.loadFileURL(page, allowingReadAccessTo: page.deletingLastPathComponent())
            window.orderFront(nil)
            windows.append(window)
            views.append(view)
        }
    }

    private func applySettings(_ view: WKWebView) {
        let paused = defaults.bool(forKey: "paused") || asleep
        let captions = defaults.bool(forKey: "captions")
        view.evaluateJavaScript("window.evoframeWallpaper&&(evoframeWallpaper.pause(\(paused)),evoframeWallpaper.captions(\(captions)))")
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        applySettings(webView)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        webView.reload()
    }

    @objc private func screensChanged(_ notification: Notification) { show() }

    @objc private func goToSleep(_ notification: Notification) {
        asleep = true
        views.forEach(applySettings)
    }

    @objc private func wakeUp(_ notification: Notification) {
        asleep = false
        views.forEach(applySettings)
    }

    // MARK: The menu

    func menuNeedsUpdate(_ menu: NSMenu) {
        menu.removeAllItems()
        let builtIn = Bundle.main.url(forResource: "wallpaper-3d", withExtension: "html") == nil ? "Built-in island" : "Built-in alpine valley"
        let name = chosenRun.flatMap { try? runPayload($0).title } ?? builtIn
        let heading = NSMenuItem(title: "Playing: " + name, action: nil, keyEquivalent: "")
        heading.isEnabled = false
        menu.addItem(heading)
        menu.addItem(.separator())
        menu.addItem(item("Choose a Run…", #selector(chooseRun), key: "o"))
        if chosenRun != nil { menu.addItem(item("Use the " + builtIn, #selector(useBuiltIn))) }
        menu.addItem(.separator())
        menu.addItem(item("Pause", #selector(togglePause), on: defaults.bool(forKey: "paused")))
        menu.addItem(item("Show Captions", #selector(toggleCaptions), on: defaults.bool(forKey: "captions")))
        menu.addItem(item("Fill All Displays", #selector(toggleDisplays), on: defaults.bool(forKey: "allDisplays")))
        menu.addItem(item("Open at Login", #selector(toggleLogin), on: SMAppService.mainApp.status == .enabled))
        menu.addItem(.separator())
        menu.addItem(item("Quit Evoframe Wallpaper", #selector(NSApplication.terminate(_:)), key: "q", target: NSApp))
    }

    private func item(_ title: String, _ action: Selector, key: String = "", on: Bool? = nil, target: AnyObject? = nil) -> NSMenuItem {
        let item = NSMenuItem(title: title, action: action, keyEquivalent: key)
        item.target = target ?? self
        if let on { item.state = on ? .on : .off }
        return item
    }

    @objc private func chooseRun() {
        let panel = NSOpenPanel()
        panel.title = "Choose an Evoframe run"
        panel.message = "Pick a Replay.json or a Watch.html that Evoframe saved."
        panel.allowedContentTypes = [.json, .html]
        panel.allowsMultipleSelection = false
        let runs = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Evoframe-Runs", isDirectory: true)
        if FileManager.default.fileExists(atPath: runs.path) { panel.directoryURL = runs }
        NSApp.activate(ignoringOtherApps: true)
        guard panel.runModal() == .OK, let url = panel.url else { return }
        do {
            _ = try runPayload(url)
            defaults.set(url.path, forKey: "run")
            show()
        } catch {
            report(error)
        }
    }

    @objc private func useBuiltIn() {
        defaults.removeObject(forKey: "run")
        show()
    }

    @objc private func togglePause() {
        defaults.set(!defaults.bool(forKey: "paused"), forKey: "paused")
        views.forEach(applySettings)
    }

    @objc private func toggleCaptions() {
        defaults.set(!defaults.bool(forKey: "captions"), forKey: "captions")
        views.forEach(applySettings)
    }

    @objc private func toggleDisplays() {
        defaults.set(!defaults.bool(forKey: "allDisplays"), forKey: "allDisplays")
        show()
    }

    @objc private func toggleLogin() {
        do {
            if SMAppService.mainApp.status == .enabled {
                try SMAppService.mainApp.unregister()
            } else {
                try SMAppService.mainApp.register()
            }
        } catch {
            report(Failure("macOS did not change the login item: " + error.localizedDescription + " Move the app to Applications and try again."))
        }
    }

    private func report(_ error: Error) {
        NSApp.activate(ignoringOtherApps: true)
        let alert = NSAlert()
        alert.messageText = "Evoframe Wallpaper"
        alert.informativeText = error.localizedDescription
        alert.runModal()
    }
}

@main
enum EvoframeWallpaper {
    @MainActor static func main() {
        let app = NSApplication.shared
        let delegate = AppDelegate()
        app.delegate = delegate
        app.setActivationPolicy(.accessory)
        withExtendedLifetime(delegate) { app.run() }
    }
}
