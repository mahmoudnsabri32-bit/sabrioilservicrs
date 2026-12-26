using System.Diagnostics;
using System.IO;
using System.Windows;
using System.Windows.Controls;
using Microsoft.Win32;
using SabriOil.Core;
using SabriOil.Core.Services;

namespace SabriOil.App.Pages;

public partial class SettingsPage : UserControl
{
    public SettingsPage() { InitializeComponent(); }

    private void Page_Loaded(object sender, RoutedEventArgs e)
    {
        using var db = AppDb.Create();
        GarageBox.Text = SettingsStore.Get(db, SettingsStore.GarageName, "Sabri Oil Services");
        PhoneBox.Text = SettingsStore.Get(db, SettingsStore.GaragePhone);
        AddressBox.Text = SettingsStore.Get(db, SettingsStore.GarageAddress);
        KmBox.Text = SettingsStore.Get(db, SettingsStore.DefaultIntervalKm, "5000");
        MonthsBox.Text = SettingsStore.Get(db, SettingsStore.DefaultIntervalMonths, "3");
        TemplateBox.Text = SettingsStore.Get(db, ReminderMessages.SettingKey, ReminderMessages.DefaultTemplate);
        CloudEmailBox.Text = SettingsStore.Get(db, CloudConfig.KeyEmail);
        RunAdminCheck.IsChecked = SettingsStore.Get(db, "RunAsAdmin", "1") != "0";
        CloudEnabledCheck.IsChecked = SettingsStore.Get(db, CloudConfig.KeyEnabled) == "1";
        var last = SettingsStore.Get(db, CloudConfig.KeyLastSync);
        CloudInfo.Text = last == "" ? "لسا ما تمت أي مزامنة." : $"آخر مزامنة ناجحة: {last}";
        UserTitle.Text = $"تغيير كلمة السر (المستخدم: {Session.UserName})";
        VersionText.Text = $"رقم النسخة: {Updater.Current.ToString(3)}";
        BackupInfo.Text = $"ملف البيانات: {AppPaths.DbPath}\nبيتعمل نسخة تلقائية يومياً (آخر 14 نسخة) في: {AppPaths.BackupDir}";
    }

    private void SaveSettings_Click(object sender, RoutedEventArgs e)
    {
        if (!int.TryParse(KmBox.Text.Trim(), out var km) || km <= 0 || !int.TryParse(MonthsBox.Text.Trim(), out var mo) || mo <= 0)
        {
            MessageBox.Show("المسافة والأشهر لازم تكون أرقام أكبر من صفر", "تنبيه", MessageBoxButton.OK, MessageBoxImage.Warning);
            return;
        }
        using var db = AppDb.Create();
        SettingsStore.Set(db, SettingsStore.GarageName, GarageBox.Text.Trim());
        SettingsStore.Set(db, SettingsStore.GaragePhone, PhoneBox.Text.Trim());
        SettingsStore.Set(db, SettingsStore.GarageAddress, AddressBox.Text.Trim());
        SettingsStore.Set(db, SettingsStore.DefaultIntervalKm, km.ToString());
        SettingsStore.Set(db, SettingsStore.DefaultIntervalMonths, mo.ToString());
        SettingsStore.Set(db, ReminderMessages.SettingKey, TemplateBox.Text);
        MessageBox.Show("تم الحفظ", "Sabri Oil Services");
    }

    private void RunAdmin_Click(object sender, RoutedEventArgs e)
    {
        using var db = AppDb.Create();
        SettingsStore.Set(db, "RunAsAdmin", RunAdminCheck.IsChecked == true ? "1" : "0");
    }

    private void Backup_Click(object sender, RoutedEventArgs e)
    {
        var dlg = new SaveFileDialog
        {
            Filter = "نسخة احتياطية|*.db",
            FileName = $"sabri-backup-{DateTime.Now:yyyy-MM-dd-HHmm}.db",
        };
        if (dlg.ShowDialog() != true) return;
        try
        {
            using var db = AppDb.Create();
            BackupService.Backup(db, dlg.FileName);
            MessageBox.Show("تم حفظ النسخة الاحتياطية", "Sabri Oil Services");
        }
        catch (Exception ex) { MessageBox.Show("فشل النسخ: " + ex.Message, "خطأ", MessageBoxButton.OK, MessageBoxImage.Error); }
    }

    private void Restore_Click(object sender, RoutedEventArgs e)
    {
        var dlg = new OpenFileDialog { Filter = "نسخة احتياطية|*.db" };
        if (dlg.ShowDialog() != true) return;
        var r = MessageBox.Show("الاستعادة بتستبدل كل البيانات الحالية بالنسخة المختارة. بنعمل نسخة أمان للبيانات الحالية قبل الاستبدال. متأكد؟",
            "تأكيد الاستعادة", MessageBoxButton.YesNo, MessageBoxImage.Warning, MessageBoxResult.No);
        if (r != MessageBoxResult.Yes) return;
        try
        {
            using (var db = AppDb.Create())
                BackupService.Backup(db, Path.Combine(AppPaths.BackupDir, $"before-restore-{DateTime.Now:yyyyMMdd-HHmmss}.db"));
            var err = BackupService.Restore(dlg.FileName, AppPaths.DbPath);
            if (err != null) { MessageBox.Show(err, "خطأ", MessageBoxButton.OK, MessageBoxImage.Error); return; }
            MessageBox.Show("تمت الاستعادة. رح يعاد تشغيل البرنامج.", "Sabri Oil Services");
            Process.Start(new ProcessStartInfo(Environment.ProcessPath!) { UseShellExecute = true });
            Application.Current.Shutdown();
        }
        catch (Exception ex) { MessageBox.Show("فشلت الاستعادة: " + ex.Message, "خطأ", MessageBoxButton.OK, MessageBoxImage.Error); }
    }

    private async void CheckUpdate_Click(object sender, RoutedEventArgs e) =>
        await Updater.CheckAndPromptAsync(Window.GetWindow(this), false);

    private async void SaveCloud_Click(object sender, RoutedEventArgs e)
    {
        var email = CloudEmailBox.Text.Trim();
        var pass = CloudPassBox.Password;
        using var db = AppDb.Create();
        var hasSavedPass = SettingsStore.Get(db, CloudConfig.KeyPassword) != "";
        var emailChanged = email != SettingsStore.Get(db, CloudConfig.KeyEmail);

        if (CloudEnabledCheck.IsChecked == true)
        {
            if (email == "") { MessageBox.Show("اكتب بريد حسابك على الموقع", "تنبيه"); return; }
            if (pass == "" && (!hasSavedPass || emailChanged))
            {
                MessageBox.Show("اكتب كلمة سر الموقع", "تنبيه");
                return;
            }
            if (pass != "")
            {
                CloudInfo.Text = "جاري اختبار الدخول...";
                var err = await CloudManager.TestLoginAsync(email, pass);
                if (err != null) { CloudInfo.Text = err; MessageBox.Show(err, "تعذر الاتصال", MessageBoxButton.OK, MessageBoxImage.Warning); return; }
                SettingsStore.Set(db, CloudConfig.KeyPassword, CloudManager.Protect(pass));
            }
        }
        SettingsStore.Set(db, CloudConfig.KeyEmail, email);
        SettingsStore.Set(db, CloudConfig.KeyEnabled, CloudEnabledCheck.IsChecked == true ? "1" : "0");
        CloudPassBox.Clear();
        if (CloudEnabledCheck.IsChecked == true)
        {
            var (ok, msg) = await CloudManager.SyncNowAsync();
            CloudInfo.Text = msg;
        }
        else
        {
            CloudInfo.Text = "تم إيقاف المزامنة.";
            CloudManager.Init();
            CloudManager.RequestSync(10);
        }
    }

    private async void SyncNow_Click(object sender, RoutedEventArgs e)
    {
        CloudInfo.Text = "جاري المزامنة...";
        var (_, msg) = await CloudManager.SyncNowAsync();
        CloudInfo.Text = msg;
    }

    private void Import_Click(object sender, RoutedEventArgs e)
    {
        var dlg = new OpenFileDialog { Filter = "ملف البيانات|*.json" };
        if (dlg.ShowDialog() != true) return;
        try
        {
            var json = File.ReadAllText(dlg.FileName);
            using var db = AppDb.Create();
            BackupService.Backup(db, Path.Combine(AppPaths.BackupDir, $"before-import-{DateTime.Now:yyyyMMdd-HHmmss}.db"));
            var r = LegacyImporter.Import(db, json);
            MessageBox.Show($"تم الاستيراد:\nعملاء: {r.Customers}\nسيارات: {r.Vehicles}\nصيانات: {r.Services}\nتم تخطي (مستورد سابقاً): {r.Skipped}",
                "Sabri Oil Services");
        }
        catch (Exception ex)
        {
            MessageBox.Show("فشل الاستيراد: " + ex.Message, "خطأ", MessageBoxButton.OK, MessageBoxImage.Error);
        }
    }

    private void OpenFolder_Click(object sender, RoutedEventArgs e) =>
        Process.Start(new ProcessStartInfo(AppPaths.BackupDir) { UseShellExecute = true });

    private void ChangePass_Click(object sender, RoutedEventArgs e)
    {
        try
        {
            using var db = AppDb.Create();
            var user = db.Users.FirstOrDefault(u => u.Username == Session.UserName);
            if (user == null) return;
            AuthService.ChangePassword(db, user.Id, OldPass.Password, NewPass.Password);
            if (SettingsStore.Get(db, "LoginRemember") == "1")
                SettingsStore.Set(db, "LoginPassProtected", CloudManager.Protect(NewPass.Password));
            OldPass.Clear();
            NewPass.Clear();
            MessageBox.Show("تم تغيير كلمة السر", "Sabri Oil Services");
        }
        catch (ArgumentException ex)
        {
            MessageBox.Show(ex.Message, "تنبيه", MessageBoxButton.OK, MessageBoxImage.Warning);
        }
    }
}
