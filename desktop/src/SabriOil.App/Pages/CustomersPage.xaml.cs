using System.Windows;
using System.Windows.Controls;
using Microsoft.EntityFrameworkCore;
using SabriOil.App.Dialogs;
using SabriOil.Core;
using SabriOil.Core.Services;

namespace SabriOil.App.Pages;

public record CustomerRow(int Id, string Name, string? Phone, string? Whatsapp, int VehicleCount, string? Notes);

public partial class CustomersPage : UserControl
{
    public CustomersPage() { InitializeComponent(); }

    private void Page_Loaded(object sender, RoutedEventArgs e) => Reload();

    private void Reload()
    {
        using var db = AppDb.Create();
        var q = SearchBox.Text.Trim();
        var rows = db.Customers.AsNoTracking()
            .Select(c => new CustomerRow(c.Id, c.Name, c.Phone, c.Whatsapp, c.Vehicles.Count, c.Notes))
            .ToList();
        if (q.Length > 0)
            rows = rows.Where(r => r.Name.Contains(q, StringComparison.OrdinalIgnoreCase)
                                   || (r.Phone ?? "").Contains(q) || (r.Whatsapp ?? "").Contains(q)).ToList();
        Grid.ItemsSource = rows.OrderBy(r => r.Name).ToList();
    }

    private void Search_Changed(object sender, TextChangedEventArgs e)
    {
        if (IsLoaded) Reload();
    }

    private void Add_Click(object sender, RoutedEventArgs e)
    {
        if (new CustomerDialog(null) { Owner = Window.GetWindow(this) }.ShowDialog() == true) Reload();
    }

    private void Edit_Click(object sender, RoutedEventArgs e)
    {
        if (sender is Button b && b.Tag is int id) EditCustomer(id);
    }

    private void Grid_DoubleClick(object sender, System.Windows.Input.MouseButtonEventArgs e)
    {
        if (Grid.SelectedItem is CustomerRow r) EditCustomer(r.Id);
    }

    private void EditCustomer(int id)
    {
        using var db = AppDb.Create();
        var c = db.Customers.AsNoTracking().FirstOrDefault(x => x.Id == id);
        if (c == null) return;
        if (new CustomerDialog(c) { Owner = Window.GetWindow(this) }.ShowDialog() == true) Reload();
    }

    private void Delete_Click(object sender, RoutedEventArgs e)
    {
        if (sender is not Button b || b.Tag is not int id) return;
        var r = MessageBox.Show("سيتم حذف العميل وكل سياراته وسجلات صيانتها نهائياً. متأكد؟", "تأكيد الحذف",
            MessageBoxButton.YesNo, MessageBoxImage.Warning, MessageBoxResult.No);
        if (r != MessageBoxResult.Yes) return;
        using var db = AppDb.Create();
        Repo.DeleteCustomer(db, id);
        Reload();
    }
}
