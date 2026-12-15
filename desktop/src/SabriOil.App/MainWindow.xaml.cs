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
            "svc" => new PlaceholderPage("الصيانة"),
            "rem" => new PlaceholderPage("التذكيرات"),
            "rep" => new PlaceholderPage("التقارير"),
            _ => new PlaceholderPage("الإعدادات والنسخ الاحتياطي"),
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
