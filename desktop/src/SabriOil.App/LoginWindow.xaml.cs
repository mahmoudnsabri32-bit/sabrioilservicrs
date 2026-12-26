using System.Windows;
using SabriOil.Core;
using SabriOil.Core.Services;

namespace SabriOil.App;

public partial class LoginWindow : Window
{
    private const string KeyRemember = "LoginRemember";
    private const string KeyUser = "LoginUser";
    private const string KeyPass = "LoginPassProtected";
    private readonly bool _firstRun;

    public LoginWindow()
    {
        InitializeComponent();
        using var db = AppDb.Create();
        _firstRun = !AuthService.HasUsers(db);
        if (_firstRun)
        {
            Heading.Text = "أهلاً بك";
            SubTitle.Text = "أول تشغيل: أنشئ حساب المدير";
            ConfirmPanel.Visibility = Visibility.Visible;
            GoButton.Content = "إنشاء الحساب والدخول";
        }
        else
        {
            SubTitle.Text = "سجّل الدخول لإدارة العملاء والسيارات والصيانة.";
            GoButton.Content = "دخول";
        }
        if (!_firstRun && SettingsStore.Get(db, KeyRemember) == "1")
        {
            UserBox.Text = SettingsStore.Get(db, KeyUser);
            var saved = CloudManager.Unprotect(SettingsStore.Get(db, KeyPass));
            if (saved != null) PassBox.Password = saved;
            RememberCheck.IsChecked = true;
        }
        Loaded += (_, _) => { if (UserBox.Text == "") UserBox.Focus(); else GoButton.Focus(); };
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
