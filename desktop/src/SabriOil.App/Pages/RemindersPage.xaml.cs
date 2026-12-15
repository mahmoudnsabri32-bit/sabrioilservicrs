using System.Diagnostics;
using System.Windows;
using System.Windows.Controls;
using SabriOil.Core;
using SabriOil.Core.Services;

namespace SabriOil.App.Pages;

public partial class RemindersPage : UserControl
{
    private string _template = ReminderMessages.DefaultTemplate;

    public RemindersPage() { InitializeComponent(); }

    private void Page_Loaded(object sender, RoutedEventArgs e)
    {
        using var db = AppDb.Create();
        _template = SettingsStore.Get(db, ReminderMessages.SettingKey, ReminderMessages.DefaultTemplate);
        Grid.ItemsSource = ReminderService.Get(db, DateTime.Today);
    }

    private void Whatsapp_Click(object sender, RoutedEventArgs e)
    {
        if (sender is not Button { Tag: ReminderItem r }) return;
        var msg = ReminderMessages.Build(_template, r);
        var url = ReminderMessages.WhatsappUrl(r.Whatsapp ?? r.Phone, msg);
        if (url == null)
        {
            MessageBox.Show("ما في رقم واتساب أو جوال لهذا العميل", "تنبيه", MessageBoxButton.OK, MessageBoxImage.Warning);
            return;
        }
        try { Process.Start(new ProcessStartInfo(url) { UseShellExecute = true }); }
        catch (Exception ex) { MessageBox.Show("تعذر فتح واتساب: " + ex.Message); }
    }

    private void Copy_Click(object sender, RoutedEventArgs e)
    {
        if (sender is not Button { Tag: ReminderItem r }) return;
        Clipboard.SetText(ReminderMessages.Build(_template, r));
    }
}
