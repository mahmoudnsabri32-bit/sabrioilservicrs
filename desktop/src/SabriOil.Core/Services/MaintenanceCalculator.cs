namespace SabriOil.Core.Services;

public enum ReminderState { Ok, HalfWay, Overdue }

public static class MaintenanceCalculator
{
    public static int? NextKm(int odometer, int? intervalKm) =>
        intervalKm.HasValue && intervalKm.Value > 0 ? odometer + intervalKm.Value : (int?)null;

    public static DateTime? NextDate(DateTime date, int? intervalMonths) =>
        intervalMonths.HasValue && intervalMonths.Value > 0 ? date.AddMonths(intervalMonths.Value) : (DateTime?)null;

    /// <summary>
    /// Overdue: وصلت الصيانة (بالتاريخ أو بالمسافة).
    /// HalfWay: وصلت نصف المدة (بالتاريخ أو بالمسافة) -> تنبيه للتواصل مع العميل وفحص المستويات.
    /// </summary>
    public static ReminderState Evaluate(DateTime serviceDate, int serviceOdometer, int? nextKm,
        DateTime? nextDate, int? currentOdometer, DateTime today)
    {
        var overdue = (nextDate.HasValue && today.Date >= nextDate.Value.Date)
                      || (nextKm.HasValue && currentOdometer.HasValue && currentOdometer.Value >= nextKm.Value);
        if (overdue) return ReminderState.Overdue;

        var half = false;
        if (nextDate.HasValue)
        {
            var span = nextDate.Value.Date - serviceDate.Date;
            var halfDate = serviceDate.Date.AddDays(span.TotalDays / 2.0);
            if (today.Date >= halfDate) half = true;
        }
        if (nextKm.HasValue && currentOdometer.HasValue)
        {
            var halfKm = serviceOdometer + (nextKm.Value - serviceOdometer) / 2;
            if (currentOdometer.Value >= halfKm) half = true;
        }
        return half ? ReminderState.HalfWay : ReminderState.Ok;
    }
}
