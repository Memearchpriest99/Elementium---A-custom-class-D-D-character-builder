// Elementium.exe: starts the native Tauri app (src-tauri\target\release\elementium.exe).
// If that build is missing or older than the sources, it is rebuilt first (a minute or two, in a console window).
// Set ELEMENTIUM_NO_BUILD=1 to skip the rebuild check.
// Build this launcher: launcher\build.cmd (uses the C# compiler that ships with Windows).
using System;
using System.Diagnostics;
using System.IO;
using System.Windows.Forms;

static class Launcher
{
    static string Root = AppDomain.CurrentDomain.BaseDirectory.TrimEnd('\\');
    static string AppExe { get { return Path.Combine(Root, "src-tauri", "target", "release", "elementium.exe"); } }

    static int Fail(string msg)
    {
        MessageBox.Show(msg, "Elementium", MessageBoxButtons.OK, MessageBoxIcon.Error);
        return 1;
    }

    // Newest write time among the files that go into the app.
    static DateTime NewestSource()
    {
        DateTime newest = DateTime.MinValue;
        Action<string> scan = null;
        scan = dir =>
        {
            if (!Directory.Exists(dir)) return;
            foreach (var f in Directory.GetFiles(dir)) { var t = File.GetLastWriteTimeUtc(f); if (t > newest) newest = t; }
            foreach (var d in Directory.GetDirectories(dir)) scan(d);
        };
        scan(Path.Combine(Root, "src"));
        scan(Path.Combine(Root, "src-tauri", "src"));
        scan(Path.Combine(Root, "src-tauri", "icons"));
        foreach (var f in new[] { "index.html", "package.json", "vite.config.ts", "src-tauri\\Cargo.toml", "src-tauri\\tauri.conf.json", "src-tauri\\capabilities\\default.json" })
        {
            var p = Path.Combine(Root, f);
            if (File.Exists(p)) { var t = File.GetLastWriteTimeUtc(p); if (t > newest) newest = t; }
        }
        return newest;
    }

    static bool NeedsBuild()
    {
        if (!File.Exists(AppExe)) return true;
        if (Environment.GetEnvironmentVariable("ELEMENTIUM_NO_BUILD") == "1") return false;
        return File.GetLastWriteTimeUtc(AppExe) < NewestSource();
    }

    static int Build()
    {
        // cmd /c so pnpm and cargo are found through the user's PATH; the child gets its own console window.
        var psi = new ProcessStartInfo("cmd.exe", "/c title Building Elementium... && echo Building Elementium (this takes a minute or two) && pnpm tauri build --no-bundle")
        {
            WorkingDirectory = Root,
            UseShellExecute = false,
        };
        // Use the machine + user PATH from the registry, so pnpm / cargo are found even if this launcher
        // was started by a process with an out-of-date environment.
        string machine = Environment.GetEnvironmentVariable("Path", EnvironmentVariableTarget.Machine) ?? "";
        string user = Environment.GetEnvironmentVariable("Path", EnvironmentVariableTarget.User) ?? "";
        psi.EnvironmentVariables["Path"] = Environment.ExpandEnvironmentVariables(machine + ";" + user);
        using (var p = Process.Start(psi)) { p.WaitForExit(); return p.ExitCode; }
    }

    [STAThread]
    static int Main()
    {
        if (!Directory.Exists(Path.Combine(Root, "src-tauri")))
            return Fail("src-tauri was not found next to Elementium.exe (" + Root + ").");
        if (NeedsBuild())
        {
            if (!Directory.Exists(Path.Combine(Root, "node_modules")))
                return Fail("Dependencies are not installed. Open a terminal in " + Root + " and run: pnpm install");
            int code = Build();
            if (code != 0 || !File.Exists(AppExe))
                return Fail("Building the app failed (exit code " + code + "). Run 'pnpm tauri build --no-bundle' in " + Root + " to see why.");
        }
        Process.Start(new ProcessStartInfo(AppExe) { WorkingDirectory = Path.GetDirectoryName(AppExe), UseShellExecute = false });
        return 0;
    }
}
