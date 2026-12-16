using System.IO;
using System.Printing;
using System.Windows;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using Microsoft.Win32;
using SabriOil.App.Printing;
using Microsoft.EntityFrameworkCore;
using SabriOil.Core;
using SabriOil.Core.Services;

namespace SabriOil.App.Dialogs;

public partial class StickerWindow : Window
{
    public StickerWindow(int vehicleId)
    {
        InitializeComponent();
        using var db = AppDb.Create();
        var v = db.Vehicles.Include(x => x.Customer).Include(x => x.ServiceRecords)
            .First(x => x.Id == vehicleId);
        _cloud = CloudManager.IsEnabled(db);
        if (_cloud && v.LegacyId == null)
        {
            v.LegacyId = Guid.NewGuid().ToString();
            db.SaveChanges();
        }
        var last = v.ServiceRecords.OrderByDescending(s => s.Date).ThenByDescending(s => s.Id).FirstOrDefault();
        var garage = SettingsStore.Get(db, SettingsStore.GarageName, "Sabri Oil Services");
        var phone = SettingsStore.Get(db, SettingsStore.GaragePhone);

        GarageText.Text = garage;
        PlateText.Text = v.PlateNumber;
        CarText.Text = v.CarName;
        OwnerText.Text = v.Customer?.Name ?? "";
        NextText.Text = last == null
            ? "—"
            : string.Join("  |  ", new[]
            {
                last.NextServiceDate?.ToString("yyyy-MM-dd"),
                last.NextServiceKm.HasValue ? $"{last.NextServiceKm:N0} كم" : null
            }.Where(x => x != null));
        if (NextText.Text.Length == 0) NextText.Text = "—";
        LastText.Text = last == null ? "" : $"آخر صيانة: {last.Date:yyyy-MM-dd} - {last.Odometer:N0} كم";
        OilText.Text = last == null ? "" : $"زيت: {$"{last.OilType} {last.Viscosity}".Trim()}";
        FooterText.Text = string.Join("  |  ", new[] { phone, SettingsStore.Get(db, SettingsStore.GarageAddress) }.Where(x => !string.IsNullOrWhiteSpace(x)));
        if (FooterText.Text.Length == 0) FooterText.Text = garage;

        var qrContent = _cloud && v.LegacyId != null
            ? CardLinks.Url(CloudManager.CardBaseUrl(db), v.LegacyId)
            : QrTextBuilder.Build(v, last, garage, phone);
        var png = QrImage_Png(qrContent);
        var bmp = new BitmapImage();
        using (var ms = new MemoryStream(png))
        {
            bmp.BeginInit();
            bmp.CacheOption = BitmapCacheOption.OnLoad;
            bmp.StreamSource = ms;
            bmp.EndInit();
        }
        bmp.Freeze();
        QrImage.Source = bmp;

        var queues = PrintTargets.Queues();
        PrinterBox.ItemsSource = queues;
        PrinterBox.SelectedItem = PrintTargets.Default(queues);

        CardStatus.Text = _cloud
            ? "جاري مزامنة البطاقة الإلكترونية..."
            : "الـ QR نص عادي (بدون إنترنت). لتفعيل البطاقة الإلكترونية: الإعدادات ثم الاتصال بالإنترنت.";
        if (_cloud) Loaded += async (_, _) => await SyncCardAsync();
    }

    private readonly bool _cloud;

    private async Task SyncCardAsync()
    {
        var (ok, msg) = await CloudManager.SyncNowAsync();
        CardStatus.Text = ok
            ? "✓ البطاقة الإلكترونية جاهزة، الـ QR بيفتحها على موبايل الزبون."
            : $"{msg}\nالـ QR رح يفتح البطاقة بعد أول مزامنة ناجحة.";
    }

    private static byte[] QrImage_Png(string text) => SabriOil.Core.Services.QrImage.Png(text);

    private void Print_Click(object sender, RoutedEventArgs e)
    {
        if (PrinterBox.SelectedItem is not PrintQueue q)
        {
            MessageBox.Show("ما في طابعة مثبتة. جرّب \"حفظ كصورة PNG\" وطبعها من أي برنامج.", "تنبيه");
            return;
        }
        try
        {
            var pd = new System.Windows.Controls.PrintDialog { PrintQueue = q };
            pd.PrintVisual(StickerRoot, "Sabri sticker");
        }
        catch (Exception ex) { MessageBox.Show("فشلت الطباعة: " + ex.Message, "خطأ", MessageBoxButton.OK, MessageBoxImage.Error); }
    }

    private void Dialog_Click(object sender, RoutedEventArgs e)
    {
        var pd = new System.Windows.Controls.PrintDialog();
        if (pd.ShowDialog() == true) pd.PrintVisual(StickerRoot, "Sabri sticker");
    }

    private void Png_Click(object sender, RoutedEventArgs e)
    {
        var dlg = new SaveFileDialog { Filter = "صورة PNG|*.png", FileName = $"sticker-{PlateText.Text}.png" };
        if (dlg.ShowDialog() != true) return;
        const double scale = 300.0 / 96.0; // 300 DPI
        var w = (int)Math.Round(StickerRoot.ActualWidth * scale);
        var h = (int)Math.Round(StickerRoot.ActualHeight * scale);
        var rtb = new RenderTargetBitmap(w, h, 300, 300, PixelFormats.Pbgra32);
        rtb.Render(StickerRoot);
        var enc = new PngBitmapEncoder();
        enc.Frames.Add(BitmapFrame.Create(rtb));
        using var fs = File.Create(dlg.FileName);
        enc.Save(fs);
        MessageBox.Show("تم الحفظ (60×90 ملم بدقة 300 DPI)", "Sabri Oil Services");
    }
}
