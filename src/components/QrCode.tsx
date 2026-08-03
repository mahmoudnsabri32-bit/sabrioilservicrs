import { useEffect, useRef } from "react";
import QRCode from "qrcode";

export function QrCode({ value, size = 160, className }: { value: string; size?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    void QRCode.toCanvas(ref.current, value, {
      width: size,
      margin: 1,
      color: { dark: "#0b0b0d", light: "#ffffff" },
    });
  }, [value, size]);

  return <canvas ref={ref} width={size} height={size} className={className} />;
}
