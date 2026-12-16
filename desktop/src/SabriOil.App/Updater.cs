using System.Diagnostics;
using System.IO;
using System.Net.Http;
using System.Reflection;
using System.Windows;
using SabriOil.Core;
using SabriOil.Core.Services;

namespace SabriOil.App;

public static class Updater
{
    private static readonly HttpClient Http = new() { Timeout = TimeSpan.FromMinutes(10) };

    public static Version Current => Assembly.GetExecutingAssembly().GetName().Version ?? new Version(0, 0, 0, 0);

    /// <param name="quiet">true عند الفتح التلقائي: لا يظهر أي رسالة إلا إذا في تحديث.</param>
    public static async Task CheckAndPromptAsync(Window owner, bool quiet)
    {
        UpdateInfo? info;
        try
        {
            using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(8));
            info = await UpdateChecker.CheckAsync(Http, Current, cts.Token);
        }
        catch
        {
            if (!quiet) MessageBox.Show(owner, "تعذر فحص التحديثات. تأكد من اتصال الإنترنت.", "Sabri Oil Services");
            return;
        }

        if (info == null)
        {
            if (!quiet) MessageBox.Show(owner, "أنت على آخر نسخة.", "Sabri Oil Services");
            return;
        }

        var ask = MessageBox.Show(owner, $"يوجد تحديث جديد ({info.Tag}).\nبياناتك ما رح تتأثر. تحديث الآن؟",
            "تحديث البرنامج", MessageBoxButton.YesNo, MessageBoxImage.Question);
        if (ask != MessageBoxResult.Yes) return;

        // ملف باسم فريد: ما يتعارض مع ملف قديم مقفول (مثلاً محاولة تحديث سابقة لسا شغالة)
        foreach (var old in Directory.GetFiles(Path.GetTempPath(), "SabriOilServices-Setup*.exe"))
        {
            try { File.Delete(old); } catch { /* مقفول: نتجاهله */ }
        }
        var path = Path.Combine(Path.GetTempPath(), $"SabriOilServices-Setup-{Guid.NewGuid():N}.exe");
        var oldTitle = owner.Title;
        try
        {
            using var resp = await Http.GetAsync(info.DownloadUrl, HttpCompletionOption.ResponseHeadersRead);
            resp.EnsureSuccessStatusCode();
            var total = resp.Content.Headers.ContentLength ?? -1;
            await using var src = await resp.Content.ReadAsStreamAsync();
            await using var dst = File.Create(path);
            var buf = new byte[81920];
            long done = 0;
            int n;
            while ((n = await src.ReadAsync(buf)) > 0)
            {
                await dst.WriteAsync(buf.AsMemory(0, n));
                done += n;
                if (total > 0) owner.Title = $"جاري تنزيل التحديث... {done * 100 / total}%";
            }
        }
        catch (Exception ex)
        {
            owner.Title = oldTitle;
            MessageBox.Show(owner, "فشل تنزيل التحديث: " + ex.Message, "خطأ", MessageBoxButton.OK, MessageBoxImage.Error);
            return;
        }
        owner.Title = oldTitle;

        try
        {
            using var db = AppDb.Create();
            BackupService.Backup(db, Path.Combine(AppPaths.BackupDir, $"before-update-{DateTime.Now:yyyyMMdd-HHmmss}.db"));
        }
        catch { /* النسخة الاحتياطية best-effort */ }

        Process.Start(new ProcessStartInfo(path, "/SILENT /SUPPRESSMSGBOXES /NORESTART /UPDATE=1") { UseShellExecute = true });
        Application.Current.Shutdown();
    }
}
