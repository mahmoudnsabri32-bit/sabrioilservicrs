using System.Windows;
using SabriOil.Core;
using SabriOil.Core.Services;

namespace SabriOil.App;

public partial class LoginWindow : Window
{
    private const string KeyRemember = "LoginRemember";
    private const string KeyUser = "LoginUser";
    private const string KeyPass = "LoginPassProtected";
    private bool _firstRun;

    public LoginWindow()
    {
        InitializeComponent();
        using var db = AppDb.Create();
        _firstRun = !AuthService.HasUsers(db);
        ApplyMode();
        if (!_firstRun && SettingsStore.Get(db, KeyRemember) == "1")
        {
            UserBox.Text = SettingsStore.Get(db, KeyUser);
            var saved = CloudManager.Unprotect(SettingsStore.Get(db, KeyPass));
            if (saved != null) PassBox.Password = saved;
            RememberCheck.IsChecked = true;
        }
        Loaded += (_, _) => { if (UserBox.Text == "") UserBox.Focus(); else GoButton.Focus(); };
    }

    private void ApplyMode()
    {
        if (_firstRun)
        {
            Heading.Text = "أهلاً بك";
            SubTitle.Text = "أول تشغيل: أنشئ حساب المدير";
            ConfirmPanel.Visibility = Visibility.Visible;
            GoButton.Content = "إنشاء الحساب والدخول";
            ForgotLink.Visibility = Visibility.Collapsed;
        }
        else
        {
            Heading.Text = "أهلاً بعودتك";
            SubTitle.Text = "سجّل الدخول لإدارة العملاء والسيارات والصيانة.";
            ConfirmPanel.Visibility = Visibility.Collapsed;
            GoButton.Content = "دخول";
            ForgotLink.Visibility = Visibility.Visible;
        }
    }

    // نسيت كلمة السر: إذا الموقع مربوط، نطلب كلمة سر الموقع كإثبات. بعدها بنمسح حساب الدخول فقط (البيانات ما بتنمسح) وبننشئ حساب جديد.
    private async void Forgot_Click(object sender, System.Windows.Input.MouseButtonEventArgs e)
    {
        try
        {
            using var db = AppDb.Create();
            var email = SettingsStore.Get(db, CloudConfig.KeyEmail);
            var stored = CloudManager.Unprotect(SettingsStore.Get(db, CloudConfig.KeyPassword));
            if (email != "" && stored != null)
            {
                var dlg = new Dialogs.ForgotDialog(email) { Owner = this };
                if (dlg.ShowDialog() != true) return;
                var ok = dlg.Password == stored || await CloudManager.TestLoginAsync(email, dlg.Password) == null;
                if (!ok)
                {
                    MessageBox.Show(this, "كلمة سر الموقع غير صحيحة.", "تنبيه", MessageBoxButton.OK, MessageBoxImage.Warning);
                    return;
                }
            }
            var ans = MessageBox.Show(this,
                "رح نمسح حساب الدخول الحالي وتنشئ حساب جديد.\nبيانات العملاء والسيارات والصيانة ما بتنمسح.\n\nمتأكد؟",
                "نسيت كلمة السر", MessageBoxButton.YesNo, MessageBoxImage.Question, MessageBoxResult.No);
            if (ans != MessageBoxResult.Yes) return;
            db.Users.RemoveRange(db.Users.ToList());
            db.SaveChanges();
            foreach (var k in new[] { KeyRemember, KeyUser, KeyPass }) SettingsStore.Set(db, k, "");
            UserBox.Clear();
            PassBox.Clear();
            RememberCheck.IsChecked = false;
            _firstRun = true;
            ApplyMode();
            UserBox.Focus();
        }
        catch (Exception ex)
        {
            MessageBox.Show(this, "تعذر الاسترجاع: " + ex.Message, "خطأ", MessageBoxButton.OK, MessageBoxImage.Error);
        }
    }

    private void Go_Click(object sender, RoutedEventArgs e)
    {
        try
        {
            using var db = AppDb.Create();
            if (_firstRun)
            {
                if (PassBox.Password != ConfirmBox.Password)
                {
                    MessageBox.Show("كلمتا السر غير متطابقتين", "تنبيه", MessageBoxButton.OK, MessageBoxImage.Warning);
                    return;
                }
                AuthService.CreateUser(db, UserBox.Text, PassBox.Password);
            }
            if (AuthService.Verify(db, UserBox.Text, PassBox.Password) == null)
            {
                MessageBox.Show("اسم المستخدم أو كلمة السر غير صحيحة", "تنبيه", MessageBoxButton.OK, MessageBoxImage.Warning);
                PassBox.Clear();
                return;
            }
            if (RememberCheck.IsChecked == true)
            {
                SettingsStore.Set(db, KeyRemember, "1");
                SettingsStore.Set(db, KeyUser, UserBox.Text.Trim());
                SettingsStore.Set(db, KeyPass, CloudManager.Protect(PassBox.Password));
            }
            else
            {
                SettingsStore.Set(db, KeyRemember, "0");
                SettingsStore.Set(db, KeyUser, "");
                SettingsStore.Set(db, KeyPass, "");
            }
            Session.UserName = UserBox.Text.Trim().ToLowerInvariant();
            DialogResult = true;
        }
        catch (Exception ex) when (ex is ArgumentException or DuplicateException)
        {
            MessageBox.Show(ex.Message, "تنبيه", MessageBoxButton.OK, MessageBoxImage.Warning);
        }
    }
}

public static class Session
{
    public static string UserName { get; set; } = "";
}
