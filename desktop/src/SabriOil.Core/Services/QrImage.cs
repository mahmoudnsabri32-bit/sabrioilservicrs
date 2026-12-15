using QRCoder;

namespace SabriOil.Core.Services;

public static class QrImage
{
    /// <summary>صورة PNG للـ QR (يدعم العربية UTF-8).</summary>
    public static byte[] Png(string text, int pixelsPerModule = 10)
    {
        using var gen = new QRCodeGenerator();
        using var data = gen.CreateQrCode(text, QRCodeGenerator.ECCLevel.M, true, false, QRCodeGenerator.EciMode.Utf8);
        return new PngByteQRCode(data).GetGraphic(pixelsPerModule);
    }
}
