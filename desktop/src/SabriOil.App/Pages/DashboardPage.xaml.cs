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
        var t = DateTime.Today;
        DateText.Text = $"{Days[(int)t.DayOfWeek]} {t.Day} {Months[t.Month - 1]} {t.Year}";
        BuildBars(db);
        BuildSummary(db, reminders);
    }

    private static readonly string[] Days = { "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت" };

    private static readonly string[] Months =
    {
        "كانون الثاني", "شباط", "آذار", "نيسان", "أيار", "حزيران", "تموز", "آب", "أيلول", "تشرين الأول", "تشرين الثاني", "كانون الأول"
    };

    private void BuildBars(AppDb db)
    {
        BarsHost.Children.Clear(); BarsHost.ColumnDefinitions.Clear();
        LabelsHost.Children.Clear(); LabelsHost.ColumnDefinitions.Clear();
        var first = new DateTime(DateTime.Today.Year, DateTime.Today.Month, 1).AddMonths(-5);
        var dates = db.ServiceRecords.Where(s => s.Date >= first).Select(s => s.Date).ToList();
        var counts = Enumerable.Range(0, 6).Select(i =>
        {
            var m = first.AddMonths(i);
            return (m, n: dates.Count(d => d.Year == m.Year && d.Month == m.Month));
        }).ToList();
        var max = Math.Max(1, counts.Max(c => c.n));
        for (var i = 0; i < counts.Count; i++)
        {
            BarsHost.ColumnDefinitions.Add(new ColumnDefinition());
            LabelsHost.ColumnDefinitions.Add(new ColumnDefinition());
            var (m, n) = counts[i];
            var col = new StackPanel { VerticalAlignment = VerticalAlignment.Bottom, HorizontalAlignment = HorizontalAlignment.Center };
            col.Children.Add(new TextBlock { Text = n.ToString(), FontWeight = FontWeights.Bold, FontSize = 12, HorizontalAlignment = HorizontalAlignment.Center });
            var bar = new Border
            {
                Width = 38,
                Height = Math.Max(4, 100.0 * n / max),
                CornerRadius = new CornerRadius(8, 8, 2, 2),
                Margin = new Thickness(0, 3, 0, 0),
                Opacity = i == counts.Count - 1 ? 0.55 : 1,
            };
            bar.SetResourceReference(Border.BackgroundProperty, "Primary");
            col.Children.Add(bar);
            System.Windows.Controls.Grid.SetColumn(col, i);
            BarsHost.Children.Add(col);
            var lbl = new TextBlock { Text = Months[m.Month - 1], FontSize = 12, HorizontalAlignment = HorizontalAlignment.Center };
            lbl.SetResourceReference(TextBlock.ForegroundProperty, "Muted");
            System.Windows.Controls.Grid.SetColumn(lbl, i);
            LabelsHost.Children.Add(lbl);
        }
    }

    private void BuildSummary(AppDb db, List<ReminderItem> reminders)
    {
        SummaryHost.Children.Clear();
        var late = reminders.Count(r => r.State == ReminderState.Overdue);
        var half = reminders.Count(r => r.State == ReminderState.HalfWay);
        var tracked = db.Vehicles.Count(v => v.ServiceRecords.Any());
        var ok = Math.Max(0, tracked - late - half);
        var total = Math.Max(1, late + half + ok);
        void Row(string label, int n, string brushKey)
        {
            var head = new Grid { Margin = new Thickness(0, 0, 0, 4) };
            head.ColumnDefinitions.Add(new ColumnDefinition());
            head.ColumnDefinitions.Add(new ColumnDefinition { Width = GridLength.Auto });
            head.Children.Add(new TextBlock { Text = label, FontSize = 13 });
            var num = new TextBlock { Text = n.ToString(), FontWeight = FontWeights.Bold, FontSize = 13 };
            System.Windows.Controls.Grid.SetColumn(num, 1);
            head.Children.Add(num);
            var track = new Grid { Height = 8, Margin = new Thickness(0, 0, 0, 12) };
            var back = new Border { CornerRadius = new CornerRadius(4) };
            back.SetResourceReference(Border.BackgroundProperty, "Track");
            var fill = new Border { CornerRadius = new CornerRadius(4), HorizontalAlignment = HorizontalAlignment.Left };
            fill.SetResourceReference(Border.BackgroundProperty, brushKey);
            track.Children.Add(back);
            track.Children.Add(fill);
            track.Loaded += (_, _) => fill.Width = Math.Max(n == 0 ? 0 : 6, track.ActualWidth * n / total);
            track.SizeChanged += (_, _) => fill.Width = Math.Max(n == 0 ? 0 : 6, track.ActualWidth * n / total);
            SummaryHost.Children.Add(head);
            SummaryHost.Children.Add(track);
        }
        Row("موعد الصيانة", late, "Primary");
        Row("منتصف المدة", half, "PillHalfFg");
        Row("سليم", ok, "PillOkFg");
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
