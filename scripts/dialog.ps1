# Drive a native Windows dialog (class #32770) from a script: find it by title with UI Automation (it is a child window of the
# app window), put a file name into its File name box and press a button. Used by scripts/cdp.mjs (docs/agents/e2e-tauri.md).
#   -Button Save|Open|OK|Cancel|Yes|No|Escape  (standard buttons are pressed by their Win32 id, so no focus is needed;
#                                               any other name is looked up in the UI Automation tree and invoked)
#   -FileName <absolute path>                    typed into the File name box first; the button is NOT pressed if that fails
param(
  [Parameter(Mandatory)][string]$Title,
  [Parameter(Mandatory)][string]$Button,
  [string]$FileName,
  [int]$TimeoutSec = 15
)
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes
Add-Type -TypeDefinition @'
using System; using System.Text; using System.Collections.Generic; using System.Runtime.InteropServices;
public static class Dlg {
  delegate bool CB(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] static extern bool EnumChildWindows(IntPtr p, CB cb, IntPtr l);
  [DllImport("user32.dll")] static extern int GetDlgCtrlID(IntPtr h);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr SendMessage(IntPtr h, uint m, IntPtr w, string l);
  [DllImport("user32.dll")] static extern IntPtr SendMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
  [DllImport("user32.dll")] static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
  static IntPtr Find(IntPtr dlg, int id, string cls) {
    IntPtr found = IntPtr.Zero;
    EnumChildWindows(dlg, (c, l) => {
      var sb = new StringBuilder(64); GetClassName(c, sb, 64);
      if (found == IntPtr.Zero && GetDlgCtrlID(c) == id && sb.ToString() == cls) found = c;
      return true;
    }, IntPtr.Zero);
    return found;
  }
  public static bool SetFileName(IntPtr dlg, string text) {
    var e = Find(dlg, 1001, "Edit"); // the File name box (the other id 1001 is a toolbar)
    if (e == IntPtr.Zero) return false;
    SendMessage(e, 0x000C, IntPtr.Zero, text); // WM_SETTEXT
    return true;
  }
  public static void Command(IntPtr dlg, int id) { SendMessage(dlg, 0x0111, (IntPtr)id, IntPtr.Zero); } // WM_COMMAND: TaskDialog buttons
  public static bool Press(IntPtr dlg, int id) {
    var b = Find(dlg, id, "Button");
    if (b == IntPtr.Zero) return false;
    SendMessage(b, 0x00F5, IntPtr.Zero, IntPtr.Zero); // BM_CLICK
    return true;
  }
}
'@
$A = [System.Windows.Automation.AutomationElement]
$C = [System.Windows.Automation.Condition]
function Find-Dialog {
  # a native dialog is a top-level window or a child window of the app window ("Tauri Window")
  $roots = @($A::RootElement)
  foreach ($w in $A::RootElement.FindAll('Children', $C::TrueCondition)) { if ($w.Current.ClassName -eq 'Tauri Window') { $roots += $w } }
  foreach ($r in $roots) {
    foreach ($w in $r.FindAll('Children', $C::TrueCondition)) {
      if ($w.Current.Name -like "*$Title*" -and $w.Current.ClassName -eq '#32770') { return $w }
    }
  }
}
$deadline = (Get-Date).AddSeconds($TimeoutSec)
$win = $null
while (-not $win -and (Get-Date) -lt $deadline) {
  $win = Find-Dialog
  if (-not $win) { Start-Sleep -Milliseconds 300 }
}
if (-not $win) { Write-Error "no dialog titled like '$Title'"; exit 2 }
$hwnd = [IntPtr]$win.Current.NativeWindowHandle
if ($FileName) {
  if (-not [Dlg]::SetFileName($hwnd, $FileName)) { Write-Error 'no File name box in the dialog (nothing was pressed)'; exit 3 }
}
$ids = @{ Save = 1; Open = 1; OK = 1; Cancel = 2; Escape = 2; Yes = 6; No = 7 } # for classic dialogs; TaskDialogs fall through below
if ($ids.ContainsKey($Button) -and [Dlg]::Press($hwnd, $ids[$Button])) {
  "pressed '$Button' in '$($win.Current.Name)'"
  exit 0
}
foreach ($b in $win.FindAll('Descendants', $C::TrueCondition)) {
  $type = $b.Current.ControlType.ProgrammaticName
  if (($type -eq 'ControlType.Button' -or $type -eq 'ControlType.Pane') -and ($b.Current.Name -replace '&', '') -eq $Button) {
    if ($b.Current.AutomationId -match '^CommandButton_(\d+)$') {
      # a TaskDialog (the native message and question boxes): its buttons are drawn, so answer with WM_COMMAND
      [Dlg]::Command($hwnd, [int]$Matches[1])
    } else {
      $b.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern).Invoke()
    }
    "pressed '$Button' in '$($win.Current.Name)'"
    exit 0
  }
}
Write-Error "no button '$Button' in '$($win.Current.Name)'"; exit 4
