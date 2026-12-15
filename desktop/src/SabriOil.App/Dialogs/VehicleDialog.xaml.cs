using System.Windows;
using Microsoft.EntityFrameworkCore;
using SabriOil.Core;
using SabriOil.Core.Models;
using SabriOil.Core.Services;

namespace SabriOil.App.Dialogs;

public partial class VehicleDialog : Window
{
    private readonly Vehicle _vehicle;

    public VehicleDialog(Vehicle? existing)
    {
        InitializeComponent();
        _vehicle = existing ?? new Vehicle();
        using (var db = AppDb.Create())
            OwnerBox.ItemsSource = db.Customers.AsNoTracking().OrderBy(c => c.Name).ToList();
        if (_vehicle.CustomerId != 0) OwnerBox.SelectedValue = _vehicle.CustomerId;
        PlateBox.Text = _vehicle.PlateNumber;
        ChassisBox.Text = _vehicle.Chassis;
        MakeBox.Text = _vehicle.Make;
        ModelBox.Text = _vehicle.Model;
        YearBox.Text = _vehicle.Year?.ToString();
        ColorBox.Text = _vehicle.Color;
        OdoBox.Text = _vehicle.CurrentOdometer?.ToString();
        NotesBox.Text = _vehicle.Notes;
    }

    private static string? Clean(string s) => string.IsNullOrWhiteSpace(s) ? null : s.Trim();

    private void Save_Click(object sender, RoutedEventArgs e)
    {
        if (OwnerBox.SelectedValue is not int ownerId)
        {
            MessageBox.Show("اختر صاحب السيارة", "تنبيه", MessageBoxButton.OK, MessageBoxImage.Warning);
            return;
        }
        int? year = null, odo = null;
        if (Clean(YearBox.Text) != null)
        {
            if (!int.TryParse(YearBox.Text.Trim(), out var y) || y < 1950 || y > DateTime.Now.Year + 1)
            {
                MessageBox.Show("سنة الصنع غير صحيحة", "تنبيه", MessageBoxButton.OK, MessageBoxImage.Warning);
                return;
            }
            year = y;
        }
        if (Clean(OdoBox.Text) != null)
        {
            if (!int.TryParse(OdoBox.Text.Trim().Replace(",", ""), out var o) || o < 0)
            {
                MessageBox.Show("قراءة العداد غير صحيحة", "تنبيه", MessageBoxButton.OK, MessageBoxImage.Warning);
                return;
            }
            odo = o;
        }

        _vehicle.CustomerId = ownerId;
        _vehicle.PlateNumber = PlateBox.Text;
        _vehicle.Chassis = ChassisBox.Text;
        _vehicle.Make = Clean(MakeBox.Text);
        _vehicle.Model = Clean(ModelBox.Text);
        _vehicle.Year = year;
        _vehicle.Color = Clean(ColorBox.Text);
        _vehicle.CurrentOdometer = odo;
        _vehicle.Notes = Clean(NotesBox.Text);
        try
        {
            using var db = AppDb.Create();
            Repo.SaveVehicle(db, _vehicle);
            DialogResult = true;
        }
        catch (Exception ex) when (ex is DuplicateException or ArgumentException)
        {
            MessageBox.Show(ex.Message, "تنبيه", MessageBoxButton.OK, MessageBoxImage.Warning);
        }
    }
}
