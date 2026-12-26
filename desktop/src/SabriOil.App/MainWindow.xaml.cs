using System.Net.Http;
using System.Net.NetworkInformation;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Threading;
using SabriOil.App.Pages;

namespace SabriOil.App;

public partial class MainWindow : Window
{
    private static readonly HttpClient WaHttp = new() { Timeout = TimeSpan.FromSeconds(6) };
    private readonly DispatcherTimer _waTimer = new() { Interval = TimeSpan.FromSeconds(30) };
    private bool _checking;
    private string _currentKey = "dash";

    public MainWindow()
    {
        InitializeComponent();
        VersionText.Text = "v" + Updater.Current.ToString(3);
        Navigate("dash");

        _waTimer.Tick += async (_, _) => await CheckWhatsappAsync();
        Loaded += async (_, _) =>
        {
            _waTimer.Start();
            await CheckWhatsappAsync();
            await Updater.CheckAndPromptAsync(this, true);
        };
        Closed += (_, _) => _waTimer.Stop();
        CloudManager.StatusChanged += UpdateSyncBadge;
        Closed += (_, _) => CloudManager.StatusChanged -= UpdateSyncBadge;
        CloudManager.DataPulled += OnDataPulled;
        Closed += (_, _) => CloudManager.DataPulled -= OnDataPulled;
        UpdateSyncBadge();
        UpdateThemeButtons();
    }

    private void Light_Click(object sender, RoutedEventArgs e) { ThemeManager.Apply(false); UpdateThemeButtons(); }
    private void Dark_Click(object sender, RoutedEventArgs e) { ThemeManager.Apply(true); UpdateThemeButtons(); }

    private void UpdateThemeButtons()
    {
        void Mark(Button b, bool on)
        {
            b.Background = on ? Brushes.White : Brushes.Transparent;
            b.Foreground = on ? new SolidColorBrush(Color.FromRgb(0x16, 0x16, 0x16)) : new SolidColorBrush(Color.FromRgb(0xC9, 0xC4, 0xBC));
        }
        Mark(LightBtn, !ThemeManager.IsDark);
        Mark(DarkBtn, ThemeManager.IsDark);
    }

    // لما ينزل شي جديد من الموقع نحدّث الصفحة الحالية (إلا الإعدادات عشان ما نمسح اللي عم تكتبه)
    private void OnDataPulled()
    {
        if (_currentKey is "cust" or "veh" or "svc" or "rem" or "dash" or "rep") Navigate(_currentKey);
    }

    private async Task CheckWhatsappAsync()
    {
        if (_checking) return;
        _checking = true;
        var ok = false;
        try
        {
            if (NetworkInterface.GetIsNetworkAvailable())
            {
                using var req = new HttpRequestMessage(HttpMethod.Head, "https://web.whatsapp.com/");
                using var resp = await WaHttp.SendAsync(req, HttpCompletionOption.ResponseHeadersRead);
                ok = true; // أي رد من خوادم واتساب يعني الاتصال شغال
            }
        }
        catch
        {
            ok = false;
        }
        finally
        {
            _checking = false;
        }
        WaDot.Fill = new SolidColorBrush(ok ? Color.FromRgb(0x25, 0xB8, 0x5A) : Color.FromRgb(0xD9, 0x3B, 0x3B));
        WaText.Text = ok ? "واتساب: أونلاين" : "واتساب: أوفلاين";
    }

    private void UpdateSyncBadge()
    {
        SyncText.Text = CloudManager.StatusText;
        SyncDot.Fill = new SolidColorBrush(CloudManager.State switch
        {
            CloudState.Ok => Color.FromRgb(0x25, 0xB8, 0x5A),
            CloudState.Syncing => Color.FromRgb(0xE8, 0xA3, 0x17),
            CloudState.Offline => Color.FromRgb(0xE8, 0xA3, 0x17),
            CloudState.Error => Color.FromRgb(0xD9, 0x3B, 0x3B),
            _ => Color.FromRgb(0x9A, 0x9A, 0x9A),
        });
    }

    private async void SyncBadge_Click(object sender, MouseButtonEventArgs e)
    {
        var (ok, msg) = await CloudManager.SyncNowAsync();
        if (!ok) MessageBox.Show(this, msg, "المزامنة", MessageBoxButton.OK, MessageBoxImage.Information);
    }

    private async void WaBadge_Click(object sender, MouseButtonEventArgs e)
    {
        WaDot.Fill = new SolidColorBrush(Color.FromRgb(0x9A, 0x9A, 0x9A));
        WaText.Text = "واتساب: جاري الفحص...";
        await CheckWhatsappAsync();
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
        _currentKey = key;

        foreach (var child in NavPanel.Children)
        {
            if (child is Button b)
            {
                var on = (b.Tag as string) == key;
                b.Background = on ? (Brush)FindResource("Primary") : Brushes.Transparent;
                b.Foreground = on ? Brushes.White : new SolidColorBrush(Color.FromRgb(0xC9, 0xC4, 0xBC));
            }
        }
    }
}
