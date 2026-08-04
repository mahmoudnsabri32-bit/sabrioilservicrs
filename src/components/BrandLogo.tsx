import logoAsset from "@/assets/sabri-logo.png.asset.json";
import { cn } from "@/lib/utils";

/** Logo mark on a light plate so the black gear stays legible on the carbon theme. */
export function BrandLogo({ className, glow = true }: { className?: string; glow?: boolean }) {
  return (
    <span className={cn("relative inline-flex shrink-0 items-center justify-center", className)}>
      {glow ? (
        <span className="red-gradient absolute inset-0 scale-125 rounded-[28%] opacity-30 blur-2xl" aria-hidden />
      ) : null}
      <span className="relative flex size-full items-center justify-center overflow-hidden rounded-[26%] border border-primary/30 bg-[#f4f4f5] p-[10%] shadow-[0_10px_30px_-10px_rgba(0,0,0,0.6)]">
        <img
          src={logoAsset.url}
          alt="Sabri Oil Service"
          className="size-full object-contain"
          loading="eager"
        />
      </span>
    </span>
  );
}
