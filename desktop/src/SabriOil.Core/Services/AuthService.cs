using System.Security.Cryptography;
using SabriOil.Core.Models;

namespace SabriOil.Core.Services;

public static class AuthService
{
    private const int Iterations = 100_000;

    public static bool HasUsers(AppDb db) => db.Users.Any();

    private static string Hash(string password, byte[] salt) =>
        Convert.ToBase64String(Rfc2898DeriveBytes.Pbkdf2(password, salt, Iterations, HashAlgorithmName.SHA256, 32));

    public static void CreateUser(AppDb db, string username, string password)
    {
        var u = (username ?? "").Trim().ToLowerInvariant();
        if (u.Length < 2) throw new ArgumentException("اسم المستخدم قصير");
        if ((password ?? "").Length < 4) throw new ArgumentException("كلمة السر لازم تكون 4 خانات على الأقل");
        if (db.Users.Any(x => x.Username == u)) throw new DuplicateException("اسم المستخدم موجود");
        var salt = RandomNumberGenerator.GetBytes(16);
        db.Users.Add(new User { Username = u, Salt = Convert.ToBase64String(salt), PasswordHash = Hash(password!, salt) });
        db.SaveChanges();
    }

    public static User? Verify(AppDb db, string username, string password)
    {
        var u = (username ?? "").Trim().ToLowerInvariant();
        var user = db.Users.FirstOrDefault(x => x.Username == u);
        if (user == null) return null;
        var expected = Convert.FromBase64String(user.PasswordHash);
        var actual = Convert.FromBase64String(Hash(password ?? "", Convert.FromBase64String(user.Salt)));
        return CryptographicOperations.FixedTimeEquals(expected, actual) ? user : null;
    }

    public static void ChangePassword(AppDb db, int userId, string oldPassword, string newPassword)
    {
        var user = db.Users.Find(userId) ?? throw new ArgumentException("المستخدم غير موجود");
        if (Verify(db, user.Username, oldPassword) == null) throw new ArgumentException("كلمة السر الحالية غير صحيحة");
        if ((newPassword ?? "").Length < 4) throw new ArgumentException("كلمة السر الجديدة لازم تكون 4 خانات على الأقل");
        var salt = RandomNumberGenerator.GetBytes(16);
        user.Salt = Convert.ToBase64String(salt);
        user.PasswordHash = Hash(newPassword!, salt);
        db.SaveChanges();
    }
}
