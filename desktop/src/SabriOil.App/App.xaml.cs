using System.IO;
using System.Windows;
using SabriOil.Core;
using SabriOil.Core.Services;

namespace SabriOil.App;

public partial class App : Application
{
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
            BackupService.AutoBackup(db, AppPaths.BackupDir);
        }
        catch (Exception ex)
        {
            MessageBox.Show("تعذر فتح قاعدة البيانات: " + ex.Message, "Sabri Oil Services", MessageBoxButton.OK, MessageBoxImage.Error);
            Shutdown(1);
            return;
        }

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
