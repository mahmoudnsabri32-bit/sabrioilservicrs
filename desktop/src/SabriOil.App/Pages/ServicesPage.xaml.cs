using System.Windows;
using System.Windows.Controls;
using Microsoft.EntityFrameworkCore;
using SabriOil.App.Dialogs;
using SabriOil.App.Printing;
using SabriOil.Core;
using SabriOil.Core.Services;

namespace SabriOil.App.Pages;

public record ServiceRow(int Id, string Date, string Plate, string CarName, string Customer, string Odometer,
    string Oil, string Filters, string Next, string Price);

public partial class ServicesPage : UserControl
{
    public ServicesPage() { InitializeComponent(); }

    private void Page_Loaded(object sender, RoutedEventArgs e) => Reload();

    private void Reload()
    {
        using var db = AppDb.Create();
        var rows = db.ServiceRecords.AsNoTracking()
            .Include(s => s.Vehicle).ThenInclude(v => v!.Customer)
            .ToList()
            .OrderByDescending(s => s.Date).ThenByDescending(s => s.Id)
            .Select(s => new ServiceRow(
                s.Id, s.Date.ToString("yyyy-MM-dd"), s.Vehicle?.PlateNumber ?? "", s.Vehicle?.CarName ?? "",
                s.Vehicle?.Customer?.Name ?? "", $"{s.Odometer:N0}",
                $"{s.OilType} {s.Viscosity} {(s.OilLiters.HasValue ? s.OilLiters + "L" : "")}".Trim(),
                s.FiltersText,
                string.Join(" / ", new[] { s.NextServiceDate?.ToString("yyyy-MM-dd"), s.NextServiceKm.HasValue ? $"{s.NextServiceKm:N0} كم" : null }.Where(x => x != null)),
                s.Price == 0 ? "" : s.Price.ToString("0.##")))
            .ToList();
        var q = SearchBox.Text.Trim();
        if (q.Length > 0)
            rows = rows.Where(r => r.Plate.Contains(q, StringComparison.OrdinalIgnoreCase)
                                   || r.Customer.Contains(q, StringComparison.OrdinalIgnoreCase)
                                   || r.Oil.Contains(q, StringComparison.OrdinalIgnoreCase)
                                   || r.CarName.Contains(q, StringComparison.OrdinalIgnoreCase)).ToList();
        Grid.ItemsSource = rows;
    }

    private void Search_Changed(object sender, TextChangedEventArgs e)
    {
        if (IsLoaded) Reload();
    }

    private void Add_Click(object sender, RoutedEventArgs e)
    {
        using (var db = AppDb.Create())
        {
            if (!db.Vehicles.Any())
            {
                MessageBox.Show("أضف سيارة أولاً من قسم السيارات.", "تنبيه", MessageBoxButton.OK, MessageBoxImage.Information);
                return;
            }
        }
        if (new ServiceDialog(null) { Owner = Window.GetWindow(this) }.ShowDialog() == true) Reload();
    }

    private void Edit_Click(object sender, RoutedEventArgs e)
    {
        if (sender is Button b && b.Tag is int id) EditService(id);
    }

    private void Grid_DoubleClick(object sender, System.Windows.Input.MouseButtonEventArgs e)
    {
        if (Grid.SelectedItem is ServiceRow r) EditService(r.Id);
    }

    private void EditService(int id)
    {
        using var db = AppDb.Create();
        var s = db.ServiceRecords.AsNoTracking().FirstOrDefault(x => x.Id == id);
        if (s == null) return;
        if (new ServiceDialog(null, s) { Owner = Window.GetWindow(this) }.ShowDialog() == true) Reload();
    }

    private void Invoice_Click(object sender, RoutedEventArgs e)
    {
        if (sender is not Button b || b.Tag is not int id) return;
        new PreviewWindow(() =>
        {
            using var db = AppDb.Create();
            return PrintHelper.Invoice(db, id);
        }, $"فاتورة {id}") { Owner = Window.GetWindow(this) }.ShowDialog();
    }

    private void Delete_Click(object sender, RoutedEventArgs e)
    {
        if (sender is not Button b || b.Tag is not int id) return;
        var r = MessageBox.Show("حذف سجل الصيانة نهائياً؟", "تأكيد الحذف",
            MessageBoxButton.YesNo, MessageBoxImage.Warning, MessageBoxResult.No);
        if (r != MessageBoxResult.Yes) return;
        using var db = AppDb.Create();
        Repo.DeleteService(db, id);
        Reload();
    }
}
