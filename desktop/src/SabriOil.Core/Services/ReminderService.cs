using Microsoft.EntityFrameworkCore;

namespace SabriOil.Core.Services;

public record ReminderItem(int VehicleId, string Plate, string CarName, string CustomerName, string? Phone, string? Whatsapp,
    ReminderState State, DateTime? DueDate, int? DueKm, DateTime LastServiceDate)
{
    public string StateText => State == ReminderState.Overdue ? "موعد الصيانة وصل" : "منتصف المدة - تواصل مع العميل";
    public string StateShort => State == ReminderState.Overdue ? "موعد الصيانة" : "منتصف المدة";
    public string DueText => string.Join(" / ", new[]
    {
        DueDate?.ToString("yyyy-MM-dd"),
        DueKm.HasValue ? $"{DueKm:N0} كم" : null
    }.Where(s => s != null));
}

public static class ReminderService
{
    public static readonly string[] HalfwayChecklist =
    {
        "مستوى زيت المحرك",
        "ماء المساحات",
        "ماء التبريد",
        "قراءة عداد السيارة والتأكد من المسافة المقطوعة"
    };

    public static List<ReminderItem> Get(AppDb db, DateTime today)
    {
        var vehicles = db.Vehicles.AsNoTracking()
            .Include(v => v.Customer).Include(v => v.ServiceRecords).ToList();
        var list = new List<ReminderItem>();
        foreach (var v in vehicles)
        {
            var last = v.ServiceRecords.OrderByDescending(s => s.Date).ThenByDescending(s => s.Id).FirstOrDefault();
            if (last == null) continue;
            var state = MaintenanceCalculator.Evaluate(last.Date, last.Odometer, last.NextServiceKm,
                last.NextServiceDate, v.CurrentOdometer, today);
            if (state == ReminderState.Ok) continue;
            list.Add(new ReminderItem(v.Id, v.PlateNumber, v.CarName, v.Customer?.Name ?? "", v.Customer?.Phone, v.Customer?.Whatsapp,
                state, last.NextServiceDate, last.NextServiceKm, last.Date));
        }
        return list.OrderByDescending(r => r.State).ThenBy(r => r.DueDate ?? DateTime.MaxValue).ToList();
    }
}
