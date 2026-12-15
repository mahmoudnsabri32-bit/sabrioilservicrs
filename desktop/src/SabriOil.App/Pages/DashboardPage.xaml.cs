using System.Windows;
using System.Windows.Controls;
using SabriOil.Core;
using SabriOil.Core.Services;

namespace SabriOil.App.Pages;

public partial class DashboardPage : UserControl
{
    public DashboardPage() { InitializeComponent(); }

    private void Page_Loaded(object sender, RoutedEventArgs e)
    {
        using var db = AppDb.Create();
        CustomersCount.Text = db.Customers.Count().ToString();
        VehiclesCount.Text = db.Vehicles.Count().ToString();
        var since = DateTime.Today.AddDays(-30);
        ServicesCount.Text = db.ServiceRecords.Count(s => s.Date >= since).ToString();
        var reminders = ReminderService.Get(db, DateTime.Today);
        AlertsCount.Text = reminders.Count.ToString();
        Grid.ItemsSource = reminders;
    }

    private void NewService_Click(object sender, RoutedEventArgs e)
    {
        if (new Dialogs.ServiceDialog(null) { Owner = Window.GetWindow(this) }.ShowDialog() == true) Page_Loaded(this, e);
    }

    private void NewVehicle_Click(object sender, RoutedEventArgs e)
    {
        using (var db = AppDb.Create())
        {
            if (!db.Customers.Any())
            {
                MessageBox.Show("أضف عميلاً أولاً من قسم العملاء.", "تنبيه", MessageBoxButton.OK, MessageBoxImage.Information);
                return;
            }
        }
        if (new Dialogs.VehicleDialog(null) { Owner = Window.GetWindow(this) }.ShowDialog() == true) Page_Loaded(this, e);
    }
}
