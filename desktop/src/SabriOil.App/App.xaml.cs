using System.IO;
using System.Windows;
using SabriOil.Core;
using SabriOil.Core.Services;

namespace SabriOil.App;

public partial class App : Application
{
    /// <summary>إعادة تعيين كلمة السر: إذا موجود ملف اسمه reset-password* بمجلد البيانات، بنمسح حساب الدخول (البيانات ما بتنمسح) وبينطلب إنشاء حساب جديد.</summary>
    private static void TryResetPassword(AppDb db)
    {
        string[] files;
        try { files = Directory.GetFiles(AppPaths.DataDir, "reset-password*"); } catch { return; }
        if (files.Length == 0) return;
        var ans = MessageBox.Show(
            "لقيت ملف إعادة تعيين كلمة السر.\nبدك تمسح حساب الدخول الحالي وتنشئ حساب جديد؟\n(بيانات العملاء والسيارات والصيانة ما بتنمسح)",
            "Sabri Oil Services", MessageBoxButton.YesNo, MessageBoxImage.Question, MessageBoxResult.No);
        foreach (var f in files) { try { File.Delete(f); } catch { } }
        if (ans != MessageBoxResult.Yes) return;
        db.Users.RemoveRange(db.Users.ToList());
        db.SaveChanges();
        foreach (var k in new[] { "LoginRemember", "LoginUser", "LoginPassProtected" })
            SettingsStore.Set(db, k, "");
    }

    private static bool IsAdmin()
    {
        using var id = System.Security.Principal.WindowsIdentity.GetCurrent();
        return new System.Security.Principal.WindowsPrincipal(id)
            .IsInRole(System.Security.Principal.WindowsBuiltInRole.Administrator);
    }

    // Returns true when an elevated copy was started. If the user cancels UAC, keep running normally.
    private static bool TryRelaunchAsAdmin()
    {
        try
        {
            var exe = Environment.ProcessPath;
            if (string.IsNullOrEmpty(exe)) return false;
            System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(exe) { UseShellExecute = true, Verb = "runas" });
            return true;
        }
        catch { return false; }
    }

    private void OnStartup(object sender, StartupEventArgs e)
    {
        ShutdownMode = ShutdownMode.OnExplicitShutdown;
        DispatcherUnhandledException += (_, args) =>
        {
            try { File.AppendAllText(Path.Combine(AppPaths.DataDir, "error.log"), $"{DateTime.Now}: {args.Exception}\n\n"); } catch { }
            MessageBox.Show("حصل خطأ: " + args.Exception.Message, "Sabri Oil Services", MessageBoxButton.OK, MessageBoxImage.Error);
            args.Handled = true;
        };

        try
        {
            using var db = AppDb.Create();
            db.Initialize();
            if (SettingsStore.Get(db, SettingsStore.GarageName) == "")
                SettingsStore.Set(db, SettingsStore.GarageName, "Sabri Oil Services");
            TryResetPassword(db);
            if (SettingsStore.Get(db, "RunAsAdmin", "1") != "0" && !IsAdmin() && TryRelaunchAsAdmin())
            {
                Shutdown();
                return;
            }
            BackupService.AutoBackup(db, AppPaths.BackupDir);
        }
        catch (Exception ex)
        {
            MessageBox.Show("تعذر فتح قاعدة البيانات: " + ex.Message, "Sabri Oil Services", MessageBoxButton.OK, MessageBoxImage.Error);
            Shutdown(1);
            return;
        }

        ThemeManager.Load();
        EventManager.RegisterClassHandler(typeof(Window), FrameworkElement.LoadedEvent,
            new RoutedEventHandler((w, _) => ThemeManager.StyleTitleBar((Window)w)));

        var login = new LoginWindow();
        if (login.ShowDialog() != true)
        {
            Shutdown();
            return;
        }
        var main = new MainWindow();
        MainWindow = main;
        ShutdownMode = ShutdownMode.OnMainWindowClose;
        main.Show();
        CloudManager.Init();
        CloudManager.RequestSync(2000);
    }
}
