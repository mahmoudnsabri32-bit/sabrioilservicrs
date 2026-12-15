using System.Windows;
using System.Windows.Controls;
using System.Windows.Documents;
using System.Windows.Media;
using Microsoft.EntityFrameworkCore;
using SabriOil.Core;
using SabriOil.Core.Models;
using SabriOil.Core.Services;

namespace SabriOil.App.Printing;

public static class PrintHelper
{
    public static void Print(FlowDocument doc, string title)
    {
        var pd = new PrintDialog();
        if (pd.ShowDialog() != true) return;
        doc.PageHeight = pd.PrintableAreaHeight;
        doc.PageWidth = pd.PrintableAreaWidth;
        doc.PagePadding = new Thickness(40);
        doc.ColumnWidth = pd.PrintableAreaWidth;
        pd.PrintDocument(((IDocumentPaginatorSource)doc).DocumentPaginator, title);
    }

    public static void PrintTo(System.Printing.PrintQueue queue, FlowDocument doc, string title)
    {
        var pd = new PrintDialog { PrintQueue = queue };
        doc.PageHeight = pd.PrintableAreaHeight;
        doc.PageWidth = pd.PrintableAreaWidth;
        doc.PagePadding = new Thickness(40);
        doc.ColumnWidth = pd.PrintableAreaWidth;
        pd.PrintDocument(((IDocumentPaginatorSource)doc).DocumentPaginator, title);
    }

    private static FlowDocument NewDoc() => new()
    {
        FlowDirection = FlowDirection.RightToLeft,
        FontFamily = new FontFamily("Segoe UI, Tahoma"),
        FontSize = 14,
    };

    private static Paragraph P(string text, double size = 14, bool bold = false, Brush? color = null, TextAlignment align = TextAlignment.Right)
    {
        var p = new Paragraph(new Run(text) { FontSize = size, FontWeight = bold ? FontWeights.Bold : FontWeights.Normal })
        {
            Margin = new Thickness(0, 0, 0, 6),
            TextAlignment = align,
        };
        if (color != null) p.Foreground = color;
        return p;
    }

    private static TableCell Cell(string text, bool bold, bool header = false)
    {
        var run = new Run(text) { FontWeight = bold ? FontWeights.SemiBold : FontWeights.Normal };
        var cell = new TableCell(new Paragraph(run))
        {
            Padding = new Thickness(6),
            BorderBrush = Brushes.LightGray,
            BorderThickness = new Thickness(0, 0, 0, 1),
        };
        if (header) cell.Background = new SolidColorBrush(Color.FromRgb(0xF3, 0xF1, 0xEE));
        return cell;
    }

    private static Table KeyValueTable(IEnumerable<(string, string)> rows)
    {
        var t = new Table { CellSpacing = 0, Margin = new Thickness(0, 10, 0, 10) };
        t.Columns.Add(new TableColumn { Width = new GridLength(170) });
        t.Columns.Add(new TableColumn());
        var g = new TableRowGroup();
        t.RowGroups.Add(g);
        foreach (var (k, v) in rows)
        {
            if (string.IsNullOrWhiteSpace(v)) continue;
            var r = new TableRow();
            r.Cells.Add(Cell(k, true));
            r.Cells.Add(Cell(v, false));
            g.Rows.Add(r);
        }
        return t;
    }

    public static FlowDocument Invoice(AppDb db, int serviceId)
    {
        var s = db.ServiceRecords.AsNoTracking()
            .Include(x => x.Vehicle).ThenInclude(v => v!.Customer)
            .First(x => x.Id == serviceId);
        var name = SettingsStore.Get(db, SettingsStore.GarageName, "Sabri Oil Services");
        var phone = SettingsStore.Get(db, SettingsStore.GaragePhone);
        var addr = SettingsStore.Get(db, SettingsStore.GarageAddress);

        var doc = NewDoc();
        doc.Blocks.Add(P(name, 24, true, new SolidColorBrush(Color.FromRgb(0xB5, 0x1F, 0x1F))));
        doc.Blocks.Add(P(string.Join(" | ", new[] { addr, phone }.Where(x => !string.IsNullOrWhiteSpace(x))), 12, false, Brushes.Gray));
        doc.Blocks.Add(P($"فاتورة صيانة رقم {s.Id:000000}", 18, true));
        doc.Blocks.Add(P($"التاريخ: {s.Date:yyyy-MM-dd}", 13));

        var v = s.Vehicle;
        doc.Blocks.Add(KeyValueTable(new[]
        {
            ("العميل", v?.Customer?.Name ?? ""),
            ("الجوال", v?.Customer?.Phone ?? ""),
            ("السيارة", v?.CarName ?? ""),
            ("رقم اللوحة", v?.PlateNumber ?? ""),
            ("العداد", $"{s.Odometer:N0} كم"),
            ("نوع الزيت", $"{s.OilType} {s.Viscosity}".Trim()),
            ("كمية الزيت", s.OilLiters.HasValue ? $"{s.OilLiters} لتر" : ""),
            ("الفلاتر المستبدلة", s.FiltersText),
            ("تفاصيل الفلاتر", s.FilterNotes ?? ""),
            ("الصيانة القادمة", string.Join(" / ", new[] { s.NextServiceDate?.ToString("yyyy-MM-dd"), s.NextServiceKm.HasValue ? $"{s.NextServiceKm:N0} كم" : null }.Where(x => x != null))),
            ("ملاحظات", s.Notes ?? ""),
        }));
        doc.Blocks.Add(P($"الإجمالي: {s.Price:0.##} ₪", 20, true));
        doc.Blocks.Add(P("شكراً لزيارتكم", 12, false, Brushes.Gray, TextAlignment.Center));
        return doc;
    }

    public static FlowDocument Report(AppDb db, DateTime from, DateTime to)
    {
        var name = SettingsStore.Get(db, SettingsStore.GarageName, "Sabri Oil Services");
        var sum = ReportService.Summary(db, from, to);
        var list = ReportService.Services(db, from, to);

        var doc = NewDoc();
        doc.Blocks.Add(P(name, 22, true, new SolidColorBrush(Color.FromRgb(0xB5, 0x1F, 0x1F))));
        doc.Blocks.Add(P($"تقرير الصيانة من {from:yyyy-MM-dd} إلى {to:yyyy-MM-dd}", 16, true));
        doc.Blocks.Add(KeyValueTable(new[]
        {
            ("عدد الصيانات", sum.ServiceCount.ToString()),
            ("إجمالي الإيراد", $"{sum.Revenue:0.##} ₪"),
            ("عملاء جدد", sum.NewCustomers.ToString()),
            ("سيارات جديدة", sum.NewVehicles.ToString()),
        }));

        var t = new Table { CellSpacing = 0 };
        for (var i = 0; i < 5; i++) t.Columns.Add(new TableColumn { Width = new GridLength(1, GridUnitType.Star) });
        var g = new TableRowGroup();
        t.RowGroups.Add(g);
        var head = new TableRow();
        foreach (var h in new[] { "التاريخ", "اللوحة", "العميل", "الزيت", "السعر" }) head.Cells.Add(Cell(h, true, true));
        g.Rows.Add(head);
        foreach (var s in list)
        {
            var r = new TableRow();
            r.Cells.Add(Cell(s.Date.ToString("yyyy-MM-dd"), false));
            r.Cells.Add(Cell(s.Vehicle?.PlateNumber ?? "", false));
            r.Cells.Add(Cell(s.Vehicle?.Customer?.Name ?? "", false));
            r.Cells.Add(Cell($"{s.OilType} {s.Viscosity}".Trim(), false));
            r.Cells.Add(Cell(s.Price == 0 ? "" : s.Price.ToString("0.##"), false));
            g.Rows.Add(r);
        }
        doc.Blocks.Add(t);
        return doc;
    }
}
