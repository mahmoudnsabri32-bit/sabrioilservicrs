import logoAsset from "@/assets/sabri-logo.png.asset.json";
import { cn } from "@/lib/utils";

export function BrandLogo({ className, glow = true }: { className?: string; glow?: boolean }) {
  return (
    <span className={cn("relative inline-flex items-center justify-center", className)}>
      {glow ? (
        <span className="red-gradient absolute inset-0 scale-125 rounded-full opacity-25 blur-2xl" aria-hidden />
      ) : null}
      <img
        src={logoAsset.url}
        alt="Sabri Oil Service"
        className="relative size-full object-contain drop-shadow-[0_6px_18px_rgba(0,0,0,0.45)]"
        loading="eager"
      />
    </span>
  );
}
