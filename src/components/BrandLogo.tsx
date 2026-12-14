import logoAsset from "@/assets/sabri-logo.png.asset.json";
import { cn } from "@/lib/utils";

/** The original mark contained in a white badge, with no cropping or glow. */
export function BrandLogo({ className }: { className?: string; glow?: boolean }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center justify-center rounded-full bg-logo-badge brand-badge shadow-[var(--shadow-lux)] ring-1 ring-logo-ring", className)}>
      <img src={logoAsset.url} alt="Sabri Oil Services" className="size-full object-contain" loading="eager" />
    </span>
  );
}
