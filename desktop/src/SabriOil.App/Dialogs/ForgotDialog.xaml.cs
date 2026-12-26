using System.Windows;

namespace SabriOil.App.Dialogs;

public partial class ForgotDialog : Window
{
    public string Password { get; private set; } = "";

    public ForgotDialog(string email)
    {
        InitializeComponent();
        EmailText.Text = email;
        Loaded += (_, _) => PwBox.Focus();
    }

    private void Ok_Click(object sender, RoutedEventArgs e)
    {
        Password = PwBox.Password;
        DialogResult = true;
    }
}
