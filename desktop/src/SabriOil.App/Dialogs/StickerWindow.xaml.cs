using System.IO;
using System.Windows;
using System.Windows.Media.Imaging;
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
        var v = db.Vehicles.AsNoTracking().Include(x => x.Customer).Include(x => x.ServiceRecords)
            .First(x => x.Id == vehicleId);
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

        var png = QrImage_Png(QrTextBuilder.Build(v, last, garage, phone));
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
    }

    private static byte[] QrImage_Png(string text) => SabriOil.Core.Services.QrImage.Png(text);

    private void Print_Click(object sender, RoutedEventArgs e)
    {
        var pd = new System.Windows.Controls.PrintDialog();
        if (pd.ShowDialog() == true) pd.PrintVisual(StickerRoot, "Sabri sticker");
    }
}
