using Microsoft.EntityFrameworkCore;
using SabriOil.Core.Models;

namespace SabriOil.Core.Services;

public record ReportSummary(int ServiceCount, double Revenue, int NewCustomers, int NewVehicles);

public static class ReportService
{
    public static List<ServiceRecord> Services(AppDb db, DateTime from, DateTime to)
    {
        var start = from.Date;
        var end = to.Date.AddDays(1);
        return db.ServiceRecords.AsNoTracking()
            .Include(s => s.Vehicle).ThenInclude(v => v!.Customer)
            .Where(s => s.Date >= start && s.Date < end)
            .ToList()
            .OrderByDescending(s => s.Date).ThenByDescending(s => s.Id).ToList();
    }

    public static ReportSummary Summary(AppDb db, DateTime from, DateTime to)
    {
        var list = Services(db, from, to);
        var start = from.Date;
        var end = to.Date.AddDays(1);
        var newCustomers = db.Customers.Count(c => c.CreatedAt >= start && c.CreatedAt < end);
        var newVehicles = db.Vehicles.Count(v => v.CreatedAt >= start && v.CreatedAt < end);
        return new ReportSummary(list.Count, list.Sum(s => s.Price), newCustomers, newVehicles);
    }
}
