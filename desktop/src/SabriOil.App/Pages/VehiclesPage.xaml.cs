using System.Windows;
using System.Windows.Controls;
using Microsoft.EntityFrameworkCore;
using SabriOil.App.Dialogs;
using SabriOil.Core;
using SabriOil.Core.Services;

namespace SabriOil.App.Pages;

public record VehicleRow(int Id, string Plate, string CarName, string Owner, string? Chassis, string? Odometer, DateTime? LastDate = null, int LastKey = 0);

public partial class VehiclesPage : UserControl
{
    public VehiclesPage() { InitializeComponent(); }

    private void Page_Loaded(object sender, RoutedEventArgs e) => Reload();

    private void Reload()
    {
        using var db = AppDb.Create();
        var q = SearchBox.Text.Trim();
        // آخر صيانة لكل سيارة: أحدث تاريخ، وإذا نفس اليوم فآخر سجل انضاف
        var last = db.ServiceRecords.AsNoTracking()
            .Select(s => new { s.VehicleId, s.Date, s.Id }).ToList()
            .GroupBy(s => s.VehicleId)
            .ToDictionary(g => g.Key, g => g.OrderByDescending(x => x.Date).ThenByDescending(x => x.Id).First());
        var rows = db.Vehicles.AsNoTracking().Include(v => v.Customer).ToList()
            .Select(v =>
            {
                last.TryGetValue(v.Id, out var l);
                return new VehicleRow(v.Id, v.PlateNumber, v.CarName, v.Customer?.Name ?? "", v.Chassis,
                    v.CurrentOdometer.HasValue ? $"{v.CurrentOdometer:N0} كم" : null,
                    l?.Date, l?.Id ?? 0);
            })
            .ToList();
        if (q.Length > 0)
            rows = rows.Where(r => r.Plate.Contains(q, StringComparison.OrdinalIgnoreCase)
                                   || (r.Chassis ?? "").Contains(q, StringComparison.OrdinalIgnoreCase)
                                   || r.Owner.Contains(q, StringComparison.OrdinalIgnoreCase)
                                   || r.CarName.Contains(q, StringComparison.OrdinalIgnoreCase)).ToList();
        // الأحدث صيانة بالأول؛ اللي ما إلها صيانة بالآخر مرتبة حسب اللوحة
        Grid.ItemsSource = rows
            .OrderByDescending(r => r.LastDate.HasValue)
            .ThenByDescending(r => r.LastDate)
            .ThenByDescending(r => r.LastKey)
            .ThenBy(r => r.Plate)
            .ToList();
    }

    private void Search_Changed(object sender, TextChangedEventArgs e)
    {
        if (IsLoaded) Reload();
    }

    private void Add_Click(object sender, RoutedEventArgs e)
    {
        using (var db = AppDb.Create())
        {
            if (!db.Customers.Any())
            {
                MessageBox.Show("أضف عميلاً أولاً من قسم العملاء.", "تنبيه", MessageBoxButton.OK, MessageBoxImage.Information);
                return;
            }
        }
        if (new VehicleDialog(null) { Owner = Window.GetWindow(this) }.ShowDialog() == true) Reload();
    }

    private void Edit_Click(object sender, RoutedEventArgs e)
    {
        if (sender is Button b && b.Tag is int id) EditVehicle(id);
    }

    private void Grid_DoubleClick(object sender, System.Windows.Input.MouseButtonEventArgs e)
    {
        if (Grid.SelectedItem is VehicleRow r) EditVehicle(r.Id);
    }

    private void EditVehicle(int id)
    {
        using var db = AppDb.Create();
        var v = db.Vehicles.AsNoTracking().FirstOrDefault(x => x.Id == id);
        if (v == null) return;
        if (new VehicleDialog(v) { Owner = Window.GetWindow(this) }.ShowDialog() == true) Reload();
    }

    private void Service_Click(object sender, RoutedEventArgs e)
    {
        if (sender is Button b && b.Tag is int id)
        {
            if (new ServiceDialog(id) { Owner = Window.GetWindow(this) }.ShowDialog() == true) Reload();
        }
    }

    private void Sticker_Click(object sender, RoutedEventArgs e)
    {
        if (sender is Button b && b.Tag is int id) new StickerWindow(id) { Owner = Window.GetWindow(this) }.ShowDialog();
    }

    private void Delete_Click(object sender, RoutedEventArgs e)
    {
        if (sender is not Button b || b.Tag is not int id) return;
        var r = MessageBox.Show("سيتم حذف السيارة وكل سجلات صيانتها نهائياً. متأكد؟", "تأكيد الحذف",
            MessageBoxButton.YesNo, MessageBoxImage.Warning, MessageBoxResult.No);
        if (r != MessageBoxResult.Yes) return;
        using var db = AppDb.Create();
        Repo.DeleteVehicle(db, id);
        Reload();
    }
}
