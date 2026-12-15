using System.Windows;
using SabriOil.Core;
using SabriOil.Core.Services;

namespace SabriOil.App;

public partial class LoginWindow : Window
{
    private readonly bool _firstRun;

    public LoginWindow()
    {
        InitializeComponent();
        using var db = AppDb.Create();
        _firstRun = !AuthService.HasUsers(db);
        if (_firstRun)
        {
            SubTitle.Text = "أول تشغيل: أنشئ حساب المدير";
            ConfirmPanel.Visibility = Visibility.Visible;
            GoButton.Content = "إنشاء الحساب والدخول";
        }
        else
        {
            SubTitle.Text = "تسجيل الدخول";
            GoButton.Content = "دخول";
        }
        Loaded += (_, _) => UserBox.Focus();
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
