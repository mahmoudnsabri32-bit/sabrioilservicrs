using System.Text;
using SabriOil.Core.Models;

namespace SabriOil.Core.Services;

public static class QrTextBuilder
{
    /// <summary>نص الـ QR: يشتغل أوفلاين على أي موبايل بدون إنترنت.</summary>
    public static string Build(Vehicle v, ServiceRecord? last, string garageName, string? garagePhone)
    {
        var sb = new StringBuilder();
        sb.AppendLine(garageName);
        sb.AppendLine($"Plate: {v.PlateNumber}");
        if (!string.IsNullOrWhiteSpace(v.CarName)) sb.AppendLine($"Car: {v.CarName}");
        if (last != null)
        {
            sb.AppendLine($"Last service: {last.Date:yyyy-MM-dd} @ {last.Odometer} km");
            if (!string.IsNullOrWhiteSpace(last.OilType) || !string.IsNullOrWhiteSpace(last.Viscosity))
                sb.AppendLine($"Oil: {last.OilType} {last.Viscosity}".TrimEnd());
            if (last.NextServiceDate.HasValue) sb.AppendLine($"Next date: {last.NextServiceDate:yyyy-MM-dd}");
            if (last.NextServiceKm.HasValue) sb.AppendLine($"Next km: {last.NextServiceKm}");
        }
        if (!string.IsNullOrWhiteSpace(garagePhone)) sb.AppendLine($"Tel: {garagePhone}");
        return sb.ToString().TrimEnd();
    }
}
