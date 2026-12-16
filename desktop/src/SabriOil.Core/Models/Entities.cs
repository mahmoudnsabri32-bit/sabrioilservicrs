namespace SabriOil.Core.Models;

public class Customer
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string? Phone { get; set; }
    public string? Whatsapp { get; set; }
    public string? Notes { get; set; }
    public string? LegacyId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.Now;
    public List<Vehicle> Vehicles { get; set; } = new();
}

public class Vehicle
{
    public int Id { get; set; }
    public int CustomerId { get; set; }
    public Customer? Customer { get; set; }
    public string PlateNumber { get; set; } = "";
    public string? Chassis { get; set; }
    public string? Make { get; set; }
    public string? Model { get; set; }
    public int? Year { get; set; }
    public string? Color { get; set; }
    public int? CurrentOdometer { get; set; }
    public string? Notes { get; set; }
    public string? LegacyId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.Now;
    public List<ServiceRecord> ServiceRecords { get; set; } = new();

    public string CarName => string.Join(" ", new[] { Make, Model, Year?.ToString() }.Where(s => !string.IsNullOrWhiteSpace(s)));
}

public class ServiceRecord
{
    public int Id { get; set; }
    public int VehicleId { get; set; }
    public Vehicle? Vehicle { get; set; }
    public DateTime Date { get; set; } = DateTime.Today;
    public int Odometer { get; set; }
    public string? OilType { get; set; }
    public string? Viscosity { get; set; }
    public double? OilLiters { get; set; }
    public bool OilFilterChanged { get; set; }
    public bool AirFilterChanged { get; set; }
    public bool FuelFilterChanged { get; set; }
    public bool CabinFilterChanged { get; set; }
    public string? FilterNotes { get; set; }
    public int? IntervalKm { get; set; }
    public int? IntervalMonths { get; set; }
    public int? NextServiceKm { get; set; }
    public DateTime? NextServiceDate { get; set; }
    public double Price { get; set; }
    public string? Notes { get; set; }
    public string? LegacyId { get; set; }

    public string FiltersText => string.Join("، ", new[]
    {
        OilFilterChanged ? "زيت" : null, AirFilterChanged ? "هواء" : null,
        FuelFilterChanged ? "وقود" : null, CabinFilterChanged ? "مكيف" : null
    }.Where(x => x != null));
}

public class User
{
    public int Id { get; set; }
    public string Username { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    public string Salt { get; set; } = "";
    public DateTime CreatedAt { get; set; } = DateTime.Now;
}

public class PendingDelete
{
    public int Id { get; set; }
    public string TableName { get; set; } = "";
    public string RemoteId { get; set; } = "";
}

public class Setting
{
    public string Key { get; set; } = "";
    public string? Value { get; set; }
}
