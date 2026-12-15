using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using SabriOil.App.Pages;

namespace SabriOil.App;

public partial class MainWindow : Window
{
    public MainWindow()
    {
        InitializeComponent();
        Navigate("dash");
        Loaded += async (_, _) => await Updater.CheckAndPromptAsync(this, true);
    }

    private void Nav_Click(object sender, RoutedEventArgs e)
    {
        if (sender is Button b && b.Tag is string key) Navigate(key);
    }

    public void Navigate(string key)
    {
        UserControl page = key switch
        {
            "dash" => new DashboardPage(),
            "cust" => new CustomersPage(),
            "veh" => new VehiclesPage(),
            "svc" => new ServicesPage(),
            "rem" => new RemindersPage(),
            "rep" => new ReportsPage(),
            _ => new SettingsPage(),
        };
        ContentHost.Content = page;

        foreach (var child in NavPanel.Children)
        {
            if (child is Button b)
                b.Background = (b.Tag as string) == key
                    ? (Brush)FindResource("Primary")
                    : Brushes.Transparent;
        }
    }
}
