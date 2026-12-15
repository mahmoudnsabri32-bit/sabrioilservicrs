using System.IO;
using System.Text;
using System.Windows;
using System.Windows.Controls;
using Microsoft.Win32;
using SabriOil.App.Dialogs;
using SabriOil.App.Printing;
using SabriOil.Core;
using SabriOil.Core.Services;

namespace SabriOil.App.Pages;

public record ReportRow(string Date, string Plate, string Customer, string Oil, string Price);

public partial class ReportsPage : UserControl
{
    public ReportsPage() { InitializeComponent(); }

    private void Page_Loaded(object sender, RoutedEventArgs e)
    {
        var now = DateTime.Today;
        FromBox.SelectedDate = new DateTime(now.Year, now.Month, 1);
        ToBox.SelectedDate = now;
        Reload();
    }

    private (DateTime from, DateTime to) Range()
    {
        var from = FromBox.SelectedDate ?? DateTime.Today.AddDays(-30);
        var to = ToBox.SelectedDate ?? DateTime.Today;
        return from <= to ? (from, to) : (to, from);
    }

    private void Reload()
    {
        var (from, to) = Range();
        using var db = AppDb.Create();
        var sum = ReportService.Summary(db, from, to);
        CountText.Text = sum.ServiceCount.ToString();
        RevenueText.Text = sum.Revenue.ToString("0.##");
        CustText.Text = sum.NewCustomers.ToString();
        VehText.Text = sum.NewVehicles.ToString();
        Grid.ItemsSource = ReportService.Services(db, from, to).Select(s => new ReportRow(
            s.Date.ToString("yyyy-MM-dd"), s.Vehicle?.PlateNumber ?? "", s.Vehicle?.Customer?.Name ?? "",
            $"{s.OilType} {s.Viscosity}".Trim(), s.Price == 0 ? "" : s.Price.ToString("0.##"))).ToList();
    }

    private void Show_Click(object sender, RoutedEventArgs e) => Reload();

    private void Print_Click(object sender, RoutedEventArgs e)
    {
        var (from, to) = Range();
        new PreviewWindow(() =>
        {
            using var db = AppDb.Create();
            return PrintHelper.Report(db, from, to);
        }, "تقرير الصيانة") { Owner = Window.GetWindow(this) }.ShowDialog();
    }

    private static string Csv(string? s) => "\"" + (s ?? "").Replace("\"", "\"\"") + "\"";

    private void Csv_Click(object sender, RoutedEventArgs e)
    {
        var (from, to) = Range();
        var dlg = new SaveFileDialog { Filter = "CSV (Excel)|*.csv", FileName = $"report-{from:yyyyMMdd}-{to:yyyyMMdd}.csv" };
        if (dlg.ShowDialog() != true) return;
        using var db = AppDb.Create();
        var sb = new StringBuilder();
        sb.AppendLine("التاريخ,اللوحة,العميل,الجوال,السيارة,العداد,الزيت,اللزوجة,الفلاتر,السعر");
        foreach (var s in ReportService.Services(db, from, to))
            sb.AppendLine(string.Join(",", new[]
            {
                Csv(s.Date.ToString("yyyy-MM-dd")), Csv(s.Vehicle?.PlateNumber), Csv(s.Vehicle?.Customer?.Name),
                Csv(s.Vehicle?.Customer?.Phone), Csv(s.Vehicle?.CarName), Csv(s.Odometer.ToString()),
                Csv(s.OilType), Csv(s.Viscosity), Csv(s.FiltersText), Csv(s.Price.ToString("0.##"))
            }));
        File.WriteAllText(dlg.FileName, sb.ToString(), new UTF8Encoding(true));
        MessageBox.Show("تم التصدير", "Sabri Oil Services");
    }
}
