import { useEffect, useRef } from "react";
import QRCode from "qrcode";
import logoAsset from "@/assets/sabri-logo.png.asset.json";

type Props = {
  value: string;
  size?: number;
  className?: string;
  /** لون الوحدات */
  dark?: string;
  /** إظهار اللوجو في منتصف الكود */
  logo?: boolean;
};

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/** رمز QR عصري: وحدات دائرية، زوايا مستديرة، ولوجو المركز */
export function QrCode({ value, size = 160, className, dark = "#0b0b0d", logo = true }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let cancelled = false;

    const dpr = Math.min(typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1, 3);
    const px = Math.round(size * dpr * 2);
    canvas.width = px;
    canvas.height = px;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const qr = QRCode.create(value, { errorCorrectionLevel: "H" });
    const count = qr.modules.size;
    const data = qr.modules.data;
    const quiet = 2;
    const total = count + quiet * 2;
    const unit = px / total;
    const off = quiet * unit;

    // الخلفية
    ctx.fillStyle = "#ffffff";
    roundRect(ctx, 0, 0, px, px, px * 0.08);
    ctx.fill();

    const isFinder = (r: number, c: number) =>
      (r < 7 && c < 7) || (r < 7 && c >= count - 7) || (r >= count - 7 && c < 7);

    // مركز اللوجو (منطقة فارغة)
    const holeSize = logo ? count * 0.24 : 0;
    const holeFrom = (count - holeSize) / 2;
    const holeTo = holeFrom + holeSize;

    ctx.fillStyle = dark;
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (!data[r * count + c]) continue;
        if (isFinder(r, c)) continue;
        if (logo && r >= holeFrom - 0.5 && r <= holeTo + 0.5 && c >= holeFrom - 0.5 && c <= holeTo + 0.5) continue;
        const x = off + c * unit;
        const y = off + r * unit;
        ctx.beginPath();
        ctx.arc(x + unit / 2, y + unit / 2, unit * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // مربعات التموضع بشكل عصري
    const drawFinder = (r: number, c: number) => {
      const x = off + c * unit;
      const y = off + r * unit;
      const s = unit * 7;
      ctx.fillStyle = dark;
      roundRect(ctx, x, y, s, s, s * 0.28);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      roundRect(ctx, x + unit, y + unit, s - unit * 2, s - unit * 2, s * 0.2);
      ctx.fill();
      ctx.fillStyle = dark;
      roundRect(ctx, x + unit * 2, y + unit * 2, s - unit * 4, s - unit * 4, s * 0.14);
      ctx.fill();
    };
    drawFinder(0, 0);
    drawFinder(0, count - 7);
    drawFinder(count - 7, 0);

    if (logo) {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        if (cancelled) return;
        const s = holeSize * unit;
        const x = off + holeFrom * unit;
        ctx.fillStyle = "#ffffff";
        roundRect(ctx, x - unit * 0.4, x - unit * 0.4, s + unit * 0.8, s + unit * 0.8, s * 0.28);
        ctx.fill();
        const ratio = img.naturalWidth / (img.naturalHeight || 1);
        const w = ratio >= 1 ? s : s * ratio;
        const h = ratio >= 1 ? s / ratio : s;
        ctx.drawImage(img, x + (s - w) / 2, x + (s - h) / 2, w, h);
      };
      img.src = logoAsset.url;
    }

    return () => {
      cancelled = true;
    };
  }, [value, size, dark, logo]);

  return <canvas ref={ref} style={{ width: size, height: size }} className={className} />;
}
