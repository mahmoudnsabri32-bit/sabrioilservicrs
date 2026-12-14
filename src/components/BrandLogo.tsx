import { cn } from "@/lib/utils";

/** Logo mark on a white round badge so the black gear stays legible on the carbon theme. */
export function BrandLogo({ className, glow = true }: { className?: string; glow?: boolean }) {
  return (
    <span className={cn("relative inline-flex shrink-0 items-center justify-center", className)}>
      {glow ? (
        <span className="red-gradient absolute inset-0 scale-125 rounded-full opacity-30 blur-2xl" aria-hidden />
      ) : null}
      <span className="relative flex size-full items-center justify-center overflow-hidden rounded-full bg-white shadow-md ring-1 ring-black/5">
        <img
          src="/logo.png"
          alt="Sabri Oil Services"
          className="size-full object-contain"
          loading="eager"
        />
      </span>
    </span>
  );
}
