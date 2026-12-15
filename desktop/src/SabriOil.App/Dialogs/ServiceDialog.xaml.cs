using System.Globalization;
using System.Windows;
using System.Windows.Controls;
using Microsoft.EntityFrameworkCore;
using SabriOil.Core;
using SabriOil.Core.Models;
using SabriOil.Core.Services;

namespace SabriOil.App.Dialogs;

public record VehicleItem(int Id, string Label, int? Odometer);

public partial class ServiceDialog : Window
{
    private readonly ServiceRecord _record;
    private readonly bool _isEdit;

    public ServiceDialog(int? vehicleId, ServiceRecord? existing = null)
    {
        InitializeComponent();
        _isEdit = existing != null;
        _record = existing ?? new ServiceRecord();

        foreach (var v in new[] { "0W-20", "0W-30", "5W-20", "5W-30", "5W-40", "10W-30", "10W-40", "15W-40", "20W-50", "75W-90" })
            ViscBox.Items.Add(v);

        using var db = AppDb.Create();
        var items = db.Vehicles.AsNoTracking().Include(v => v.Customer).ToList()
            .OrderBy(v => v.PlateNumber)
            .Select(v => new VehicleItem(v.Id, $"{v.PlateNumber} - {v.CarName} - {v.Customer?.Name}", v.CurrentOdometer))
            .ToList();
        VehicleBox.ItemsSource = items;

        if (_isEdit)
        {
            VehicleBox.SelectedValue = _record.VehicleId;
            VehicleBox.IsEnabled = false;
            DateBox.SelectedDate = _record.Date;
            OdoBox.Text = _record.Odometer.ToString();
            OilBox.Text = _record.OilType;
            ViscBox.Text = _record.Viscosity;
            LitersBox.Text = _record.OilLiters?.ToString(CultureInfo.InvariantCulture);
            OilFilterCheck.IsChecked = _record.OilFilterChanged;
            AirFilterCheck.IsChecked = _record.AirFilterChanged;
            FuelFilterCheck.IsChecked = _record.FuelFilterChanged;
            CabinFilterCheck.IsChecked = _record.CabinFilterChanged;
            FilterNotesBox.Text = _record.FilterNotes;
            IntervalKmBox.Text = _record.IntervalKm?.ToString();
            IntervalMonthsBox.Text = _record.IntervalMonths?.ToString();
            PriceBox.Text = _record.Price == 0 ? "" : _record.Price.ToString(CultureInfo.InvariantCulture);
            NotesBox.Text = _record.Notes;
            Title = "تعديل صيانة";
        }
        else
        {
            DateBox.SelectedDate = DateTime.Today;
            OilFilterCheck.IsChecked = true;
            IntervalKmBox.Text = SettingsStore.Get(db, SettingsStore.DefaultIntervalKm, "5000");
            IntervalMonthsBox.Text = SettingsStore.Get(db, SettingsStore.DefaultIntervalMonths, "3");
            if (vehicleId.HasValue) VehicleBox.SelectedValue = vehicleId.Value;
        }
    }

    private void Vehicle_Changed(object sender, SelectionChangedEventArgs e)
    {
        if (_isEdit) return;
        if (VehicleBox.SelectedItem is VehicleItem v && v.Odometer.HasValue) OdoBox.Text = v.Odometer.ToString();
    }

    private static string? Clean(string? s) => string.IsNullOrWhiteSpace(s) ? null : s.Trim();

    private static bool TryInt(string? s, out int? value)
    {
        value = null;
        if (string.IsNullOrWhiteSpace(s)) return true;
        if (!int.TryParse(s.Trim().Replace(",", ""), out var n) || n < 0) return false;
        value = n;
        return true;
    }

    private static bool TryDouble(string? s, out double? value)
    {
        value = null;
        if (string.IsNullOrWhiteSpace(s)) return true;
        if (!double.TryParse(s.Trim().Replace(",", "."), NumberStyles.Float, CultureInfo.InvariantCulture, out var n) || n < 0) return false;
        value = n;
        return true;
    }

    private void Warn(string msg) => MessageBox.Show(msg, "تنبيه", MessageBoxButton.OK, MessageBoxImage.Warning);

    private void Save_Click(object sender, RoutedEventArgs e)
    {
        if (VehicleBox.SelectedValue is not int vehicleId) { Warn("اختر السيارة"); return; }
        if (!TryInt(OdoBox.Text, out var odo) || odo == null) { Warn("اكتب قراءة العداد بشكل صحيح"); return; }
        if (!TryInt(IntervalKmBox.Text, out var ikm)) { Warn("مسافة الصيانة القادمة غير صحيحة"); return; }
        if (!TryInt(IntervalMonthsBox.Text, out var imo)) { Warn("عدد الأشهر غير صحيح"); return; }
        if (!TryDouble(LitersBox.Text, out var liters)) { Warn("كمية الزيت غير صحيحة"); return; }
        if (!TryDouble(PriceBox.Text, out var price)) { Warn("السعر غير صحيح"); return; }

        _record.VehicleId = vehicleId;
        _record.Date = DateBox.SelectedDate ?? DateTime.Today;
        _record.Odometer = odo.Value;
        _record.OilType = Clean(OilBox.Text);
        _record.Viscosity = Clean(ViscBox.Text);
        _record.OilLiters = liters;
        _record.OilFilterChanged = OilFilterCheck.IsChecked == true;
        _record.AirFilterChanged = AirFilterCheck.IsChecked == true;
        _record.FuelFilterChanged = FuelFilterCheck.IsChecked == true;
        _record.CabinFilterChanged = CabinFilterCheck.IsChecked == true;
        _record.FilterNotes = Clean(FilterNotesBox.Text);
        _record.IntervalKm = ikm;
        _record.IntervalMonths = imo;
        _record.Price = price ?? 0;
        _record.Notes = Clean(NotesBox.Text);
        if (_isEdit) { _record.NextServiceKm = null; _record.NextServiceDate = null; }

        try
        {
            using var db = AppDb.Create();
            if (_isEdit) Repo.UpdateService(db, _record);
            else Repo.AddService(db, _record);
            DialogResult = true;
        }
        catch (ArgumentException ex)
        {
            Warn(ex.Message);
        }
    }
}
