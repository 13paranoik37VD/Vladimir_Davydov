using System.Diagnostics;
using System.Net;
using System.Net.NetworkInformation;
using System.Text.Json;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Win32;

namespace D3PBAlpha;

internal static class Program
{
    [STAThread]
    private static void Main()
    {
        ApplicationConfiguration.Initialize();
        using var instance = new Mutex(true, @"Local\D3PB.Alpha100", out bool first);
        if (!first) { MessageBox.Show("Alpha уже запущена."); return; }
        Application.Run(new Desktop());
    }
}

internal sealed class Desktop : Form
{
    private const string Title = "D3 Project Builder 1.0.0 Alpha";
    private const string Origin = "http://127.0.0.1:8768";
    private const string Channel = """
        window.webkit ??= {};
        window.webkit.messageHandlers ??= {};
        window.webkit.messageHandlers.d3pbNative = {postMessage: value => window.chrome.webview.postMessage(value)};
        """;
    private readonly string home = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), Title);
    private readonly string resources = Path.Combine(AppContext.BaseDirectory, "Resources");
    private readonly WebView2 web = new() { Dock = DockStyle.Fill };
    private readonly MenuStrip menus = new() { Dock = DockStyle.Top, Visible = false };
    private readonly List<Tool> tools = new();
    private Process? bridge;
    private CoreWebView2Environment? environment;
    private bool ready, quitting, allowClose;

    public Desktop()
    {
        Text = Title;
        MinimumSize = new Size(800, 540);
        WindowState = FormWindowState.Maximized;
        Controls.Add(web);
        Controls.Add(menus);
        MainMenuStrip = menus;
        Shown += async (_, _) => await Start();
        SystemEvents.DisplaySettingsChanged += ScreensChanged;
    }

    private async Task Start()
    {
        try
        {
            Directory.CreateDirectory(home);
            if (IPGlobalProperties.GetIPGlobalProperties().GetActiveTcpListeners().Any(endpoint => endpoint.Port == 8768))
                throw new InvalidOperationException("Порт Alpha 8768 уже занят.");
            string seed = Path.Combine(resources, "D3_Project_Builder.html");
            string page = Path.Combine(home, "D3_Project_Builder.html");
            string temporary = page + ".new";
            File.Copy(seed, temporary, true);
            File.Move(temporary, page, true);
            var start = new ProcessStartInfo("py.exe") { UseShellExecute = false, CreateNoWindow = true, WorkingDirectory = resources };
            foreach (string arg in new[] { "-3", Path.Combine(resources, "bridge.py"), "--seed", seed, "--port", "8768", "--no-browser" })
                start.ArgumentList.Add(arg);
            start.Environment["D3PB_HOME"] = home;
            start.Environment["D3PB_PREVIEW"] = "alpha100";
            start.Environment["PYTHONUNBUFFERED"] = "1";
            bridge = Process.Start(start) ?? throw new InvalidOperationException("Не удалось запустить Python Bridge.");
            using var client = new HttpClient { Timeout = TimeSpan.FromSeconds(1) };
            bool listening = false;
            for (int attempt = 0; attempt < 50 && !bridge.HasExited; attempt++)
            {
                try
                {
                    using var response = await client.GetAsync(Origin + "/bridge/info");
                    if (response.IsSuccessStatusCode)
                    {
                        using var info = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
                        listening = info.RootElement.TryGetProperty("token", out var token) && !string.IsNullOrEmpty(token.GetString());
                        if (listening) break;
                    }
                }
                catch (HttpRequestException) { }
                catch (TaskCanceledException) { }
                await Task.Delay(300);
            }
            if (!listening || bridge.HasExited) throw new InvalidOperationException("Bridge не запустился.");
            environment = await CoreWebView2Environment.CreateAsync(userDataFolder: Path.Combine(home, "WebView2"));
            await web.EnsureCoreWebView2Async(environment);
            var core = web.CoreWebView2;
            await core.AddScriptToExecuteOnDocumentCreatedAsync(Channel);
            core.NavigationStarting += (_, args) => { ready = false; if (!Local(args.Uri)) args.Cancel = true; };
            core.NavigationCompleted += (_, args) => ready = args.IsSuccess;
            core.NewWindowRequested += NewWindow;
            core.WebMessageReceived += MainMessage;
            core.Navigate(Origin);
        }
        catch (Exception ex)
        {
            MessageBox.Show(this, ex.Message, Title, MessageBoxButtons.OK, MessageBoxIcon.Error);
            allowClose = true;
            Close();
        }
    }

    private static bool Local(string uri) => Uri.TryCreate(uri, UriKind.Absolute, out var address) && address.GetLeftPart(UriPartial.Authority) == Origin;
    private static bool Blank(string uri) => uri == "about:blank" || uri == "" || uri == "about:blank#d3pb-alpha-tool";
    private static string String(JsonElement value, string name) => value.TryGetProperty(name, out var entry) && entry.ValueKind == JsonValueKind.String ? entry.GetString() ?? "" : "";
    private static bool Flag(JsonElement value, string name) => value.TryGetProperty(name, out var entry) && entry.ValueKind == JsonValueKind.True;
    private static int Number(JsonElement value, string name, int fallback) => value.TryGetProperty(name, out var entry) && entry.TryGetDouble(out double n) && double.IsFinite(n) ? (int)Math.Clamp(n, -100000, 100000) : fallback;

    private async void MainMessage(object? sender, CoreWebView2WebMessageReceivedEventArgs args)
    {
        if (!Local(args.Source)) return;
        using var data = JsonDocument.Parse(args.WebMessageAsJson);
        var message = data.RootElement;
        switch (String(message, "kind"))
        {
            case "menus":
                if (!message.TryGetProperty("groups", out var groups) || groups.ValueKind != JsonValueKind.Array) return;
                menus.Items.Clear();
                foreach (var group in groups.EnumerateArray())
                {
                    var menu = new ToolStripMenuItem(String(group, "title"));
                    foreach (var item in group.GetProperty("items").EnumerateArray())
                    {
                        string id = String(item, "id");
                        menu.DropDownItems.Add(String(item, "title"), null, async (_, _) => await web.ExecuteScriptAsync($"window.d3pbNativeCommand051?.({JsonSerializer.Serialize(id)})"));
                    }
                    menus.Items.Add(menu);
                }
                menus.Visible = true;
                await web.ExecuteScriptAsync("window.d3pbNativeReady051?.()");
                break;
            case "alphaQuitResult":
                if (!quitting) return;
                quitting = false;
                if (Flag(message, "saved")) { allowClose = true; Close(); }
                else if (!Flag(message, "cancelled")) MessageBox.Show(this, "Завершите активную операцию и сохраните проект перед выходом.", Title);
                break;
        }
    }

    private async void NewWindow(object? sender, CoreWebView2NewWindowRequestedEventArgs args)
    {
        args.Handled = true;
        if (!Blank(args.Uri) || environment is null) return;
        using var deferred = new DeferralScope(args.GetDeferral());
        var tool = new Tool(this);
        try
        {
            await tool.Web.EnsureCoreWebView2Async(environment);
            var core = tool.Web.CoreWebView2;
            core.NavigationStarting += (_, nav) => { if (!Blank(nav.Uri)) nav.Cancel = true; };
            core.WebMessageReceived += (_, message) => tool.Handle(message);
            core.WindowCloseRequested += (_, _) => tool.Finish();
            tools.Add(tool);
            args.NewWindow = core;
            tool.StartPosition = FormStartPosition.Manual;
            var area = Screen.FromControl(this).WorkingArea;
            tool.Location = new Point(area.Left + (area.Width - tool.Width) / 2, area.Top + (area.Height - tool.Height) / 2);
            tool.Show();
        }
        catch (Exception ex)
        {
            tool.Finish();
            MessageBox.Show(this, ex.Message, Title);
        }
    }

    private sealed class DeferralScope(CoreWebView2Deferral deferral) : IDisposable
    {
        public void Dispose() => deferral.Complete();
    }

    private void ScreensChanged(object? sender, EventArgs args)
    {
        if (IsDisposed || !IsHandleCreated) return;
        BeginInvoke((Action)(() => { foreach (var tool in tools.ToArray()) tool.Clamp(); }));
    }

    protected override async void OnFormClosing(FormClosingEventArgs e)
    {
        if (allowClose || !ready) { base.OnFormClosing(e); return; }
        e.Cancel = true;
        if (quitting) return;
        quitting = true;
        Activate();
        try
        {
            await web.ExecuteScriptAsync("""
                (async () => { try {
                  const result = await window.d3pbNativeSave051?.();
                  chrome.webview.postMessage({kind:'alphaQuitResult', saved:result===true, cancelled:result==='cancelled'});
                } catch { chrome.webview.postMessage({kind:'alphaQuitResult', saved:false}); } })();
                """);
        }
        catch { quitting = false; }
    }

    protected override void OnFormClosed(FormClosedEventArgs e)
    {
        SystemEvents.DisplaySettingsChanged -= ScreensChanged;
        foreach (var tool in tools.ToArray()) tool.Finish();
        if (bridge is { HasExited: false }) bridge.Kill(entireProcessTree: true);
        bridge?.Dispose();
        base.OnFormClosed(e);
    }

    private sealed class Tool : Form
    {
        private readonly Desktop desktop;
        private string id = "";
        private bool closing, adjusting;
        public WebView2 Web { get; } = new() { Dock = DockStyle.Fill };

        public Tool(Desktop desktop)
        {
            this.desktop = desktop;
            Text = Title;
            MinimumSize = new Size(280, 180);
            Size = new Size(650, 540);
            StartPosition = FormStartPosition.CenterParent;
            Controls.Add(Web);
            Move += (_, _) => Save();
            Resize += (_, _) => Save();
        }

        public void Handle(CoreWebView2WebMessageReceivedEventArgs args)
        {
            if (!Blank(args.Source) && !Local(args.Source)) return;
            using var data = JsonDocument.Parse(args.WebMessageAsJson);
            var message = data.RootElement;
            switch (String(message, "kind"))
            {
                case "alphaToolConfigure":
                    var next = String(message, "id");
                    if (next.Length == 0 || next.Length > 400 || id.Length != 0 && id != next) return;
                    id = next;
                    Text = String(message, "title");
                    adjusting = true;
                    if (message.TryGetProperty("frame", out var frame) && frame.ValueKind == JsonValueKind.Object)
                    {
                        Bounds = new Rectangle(Number(frame, "x", Left), Number(frame, "y", Top), Math.Max(280, Number(frame, "width", Width)), Math.Max(180, Number(frame, "height", Height)));
                    }
                    TopMost = Flag(message, "pinned");
                    WindowState = Flag(message, "minimized") ? FormWindowState.Minimized : FormWindowState.Normal;
                    adjusting = false;
                    Clamp();
                    break;
                case "alphaToolPin": TopMost = Flag(message, "pinned"); break;
                case "alphaToolVisibility": Visible = Flag(message, "visible"); break;
                case "alphaToolMainFocus": desktop.Activate(); break;
                case "alphaToolFocus": Show(); if (WindowState == FormWindowState.Minimized) WindowState = FormWindowState.Normal; Activate(); break;
                case "alphaToolMinimize": WindowState = Flag(message, "minimized") ? FormWindowState.Minimized : FormWindowState.Normal; break;
            }
        }

        public void Clamp()
        {
            if (WindowState == FormWindowState.Minimized) return;
            var current = Bounds;
            var area = Screen.AllScreens.Any(s => s.WorkingArea.IntersectsWith(current)) ? Screen.FromRectangle(current).WorkingArea : Screen.FromControl(desktop).WorkingArea;
            int width = Math.Min(current.Width, area.Width), height = Math.Min(current.Height, area.Height);
            adjusting = true;
            Bounds = new Rectangle(Math.Clamp(current.X, area.Left, area.Right - width), Math.Clamp(current.Y, area.Top, area.Bottom - height), width, height);
            adjusting = false;
            Save();
        }

        private async void Save()
        {
            if (adjusting || closing || id.Length == 0 || desktop.web.CoreWebView2 is null) return;
            var frame = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
            var arguments = JsonSerializer.Serialize(new object[] { id, new { x = frame.X, y = frame.Y, width = frame.Width, height = frame.Height, screenId = Screen.FromRectangle(frame).DeviceName, minimized = WindowState == FormWindowState.Minimized } });
            try { await desktop.web.ExecuteScriptAsync($"window.alphaDetached?.nativeGeometry(...{arguments})"); }
            catch (InvalidOperationException) { }
        }

        protected override async void OnFormClosing(FormClosingEventArgs e)
        {
            if (closing || id.Length == 0) { base.OnFormClosing(e); return; }
            e.Cancel = true;
            desktop.Activate();
            try { if (await Web.ExecuteScriptAsync("window.alphaRequestClose?.()") != "true") Finish(); }
            catch { Finish(); }
        }

        public void Finish()
        {
            if (closing) return;
            closing = true;
            desktop.tools.Remove(this);
            Close();
            Dispose();
        }
    }
}
