using System.Runtime.InteropServices;
using System.Windows;
using System.Windows.Interop;
using System.Windows.Media;
using SabriOil.Core;
using SabriOil.Core.Services;

namespace SabriOil.App;

/// <summary>الثيم الفاتح/الداكن: بيبدّل الألوان (موارد ديناميكية) وشريط عنوان النافذة.</summary>
public static class ThemeManager
{
    private const string SettingKey = "Theme";

    public static bool IsDark { get; private set; }
    public static event Action? Changed;

    [DllImport("dwmapi.dll")]
    private static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int value, int size);

    private static SolidColorBrush B(string hex) => new((Color)ColorConverter.ConvertFromString(hex));

    private static readonly Dictionary<string, string> Light = new()
    {
        ["Bg"] = "#F4F3F1", ["Surface"] = "#FFFFFF", ["Card"] = "#FFFFFF", ["Line"] = "#E7E4DF", ["Fg"] = "#1B1A19",
        ["Muted"] = "#6B665F", ["Head"] = "#F7F6F4", ["Chip"] = "#FBE9E9", ["ChipText"] = "#B51F1F", ["Track"] = "#EEEBE6",
        ["Link"] = "#B51F1F", ["Side"] = "#161616", ["Dark"] = "#161616", ["Hover"] = "#F7F3F3", ["Selected"] = "#FBE9E9",
        ["InputBg"] = "#FFFFFF", ["InputLine"] = "#DDD9D2", ["GhostBg"] = "#EFEDE9", ["NoticeBg"] = "#FFF3D6", ["NoticeText"] = "#6B4A00",
        ["PillLateBg"] = "#FBE4E4", ["PillLateFg"] = "#8F1616", ["PillHalfBg"] = "#FFF0CC", ["PillHalfFg"] = "#7A5200",
        ["PillOkBg"] = "#DDF3E4", ["PillOkFg"] = "#1B6B3A",
    };

    private static readonly Dictionary<string, string> Dark = new()
    {
        ["Bg"] = "#0F0F10", ["Surface"] = "#1A1A1C", ["Card"] = "#1A1A1C", ["Line"] = "#2A2A2D", ["Fg"] = "#F2F0ED",
        ["Muted"] = "#A8A39B", ["Head"] = "#222225", ["Chip"] = "#3A1717", ["ChipText"] = "#FF9C9C", ["Track"] = "#2A2A2D",
        ["Link"] = "#FF9C9C", ["Side"] = "#09090A", ["Dark"] = "#09090A", ["Hover"] = "#242427", ["Selected"] = "#3A1F1F",
        ["InputBg"] = "#202023", ["InputLine"] = "#3A3A3E", ["GhostBg"] = "#26262A", ["NoticeBg"] = "#3A2E0F", ["NoticeText"] = "#FFD98A",
        ["PillLateBg"] = "#3A1717", ["PillLateFg"] = "#FFB4B4", ["PillHalfBg"] = "#3A2E0F", ["PillHalfFg"] = "#FFD98A",
        ["PillOkBg"] = "#12301D", ["PillOkFg"] = "#8FE0AB",
    };

    public static void Load()
    {
        try
        {
            using var db = AppDb.Create();
            Apply(SettingsStore.Get(db, SettingKey) == "dark", false);
        }
        catch { Apply(false, false); }
    }

    public static void Apply(bool dark, bool save = true)
    {
        IsDark = dark;
        var res = Application.Current.Resources;
        foreach (var kv in dark ? Dark : Light) res[kv.Key] = B(kv.Value);
        foreach (Window w in Application.Current.Windows) StyleTitleBar(w);
        if (save)
        {
            try
            {
                using var db = AppDb.Create();
                db.RaiseChanged = false;
                SettingsStore.Set(db, SettingKey, dark ? "dark" : "light");
            }
            catch { }
        }
        Changed?.Invoke();
    }

    /// <summary>يخلي شريط عنوان ويندوز داكن لما الثيم داكن.</summary>
    public static void StyleTitleBar(Window w)
    {
        try
        {
            var hwnd = new WindowInteropHelper(w).Handle;
            if (hwnd == IntPtr.Zero) return;
            var v = IsDark ? 1 : 0;
            if (DwmSetWindowAttribute(hwnd, 20, ref v, sizeof(int)) != 0)
                DwmSetWindowAttribute(hwnd, 19, ref v, sizeof(int));
        }
        catch { }
    }
}
