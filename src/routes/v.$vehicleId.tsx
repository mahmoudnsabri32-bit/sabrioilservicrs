import { createFileRoute, useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CalendarClock, Car, Gauge, MapPin, Phone, ShieldCheck, User, Wrench } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { computeNext, formatNumber, type Service, type Vehicle } from "@/lib/service-status";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/BrandLogo";

export const Route = createFileRoute("/v/$vehicleId")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "بطاقة خدمة المركبة | Sabri Oil Services" },
      { name: "description", content: "بطاقة خدمة رقمية تعرض بيانات العميل وسجل تغيير الزيت وموعد الصيانة القادم." },
      { property: "og:title", content: "بطاقة خدمة المركبة | Sabri Oil Services" },
      { property: "og:description", content: "امسح رمز QR لمعرفة سجل الخدمات وموعد تغيير الزيت القادم لسيارتك." },
    ],
  }),
  component: PublicCard,
});

type Card = {
  vehicle?: Omit<Vehicle, "vin">;
  customer_name?: string;
  garage?: { name: string; phone: string; whatsapp: string; address: string; maps_url: string };
  services?: Service[];
  customer_km_per_day?: number | null;
} | null;

function PublicCard() {
  const { vehicleId } = useParams({ from: "/v/$vehicleId" });
  const { data, isLoading } = useQuery({
    queryKey: ["public-card", vehicleId],
    queryFn: async (): Promise<Card> => {
      const { data, error } = await supabase.rpc("public_vehicle_card", { _vehicle_id: vehicleId });
      if (error) throw error;
      return data as Card;
    },
  });

  const vehicle = data?.vehicle;
  const services = data?.services ?? [];
  const last = services[0] ?? null;
  const next = vehicle
    ? computeNext(vehicle, last, services, data?.customer_km_per_day ?? null)
    : {
        status: "unknown" as const,
        nextKm: null,
        nextDate: null,
        daysLeft: null,
        kmLeft: null,
        kmPerDay: null,
        kmPerDaySource: null,
        estimatedDate: null,
        isEstimated: false,
      };


  const statusText: Record<string, string> = {
    normal: "الصيانة سليمة",
    soon: "اقترب موعد تغيير الزيت",
    overdue: "تغيير الزيت متأخر",
    unknown: "لا توجد بيانات خدمة",
  };

  const accent =
    next.status === "overdue"
      ? { text: "text-destructive", ring: "oklch(0.62 0.2 25)", chip: "border-destructive/40 bg-destructive/10" }
      : next.status === "soon"
        ? { text: "text-warning", ring: "oklch(0.8 0.15 75)", chip: "border-warning/40 bg-warning/10" }
        : next.status === "normal"
          ? { text: "text-success", ring: "oklch(0.72 0.16 150)", chip: "border-success/40 bg-success/10" }
          : { text: "text-muted-foreground", ring: "oklch(0.6 0 0)", chip: "border-border bg-card" };

  const intervalKm = vehicle?.interval_km ?? 5000;
  const progress =
    next.kmLeft == null ? 0 : Math.max(0, Math.min(1, 1 - next.kmLeft / Math.max(1, intervalKm)));
  const ringSize = 148;
  const radius = 64;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="relative min-h-screen bg-background px-4 pb-16 pt-8">
      <div className="carbon-panel absolute inset-0" />
      <div className="red-gradient absolute -top-40 left-1/2 size-[26rem] -translate-x-1/2 rounded-full opacity-25 blur-3xl" />
      <div className="red-gradient absolute bottom-0 right-0 size-72 rounded-full opacity-10 blur-3xl" />

      <main className="relative z-10 mx-auto w-full max-w-md space-y-5">
        <header className="glass-panel relative overflow-hidden rounded-3xl p-6 text-center">
          <div className="red-gradient absolute inset-x-0 top-0 h-1" />
          <div className="mx-auto mb-3 flex justify-center">
            <div className="rounded-full border border-primary/25 bg-background/50 p-2">
              <BrandLogo className="size-20" />
            </div>
          </div>
          <h1 className="font-display gold-text text-2xl font-extrabold tracking-tight">
            {data?.garage?.name || "Sabri Oil Services"}
          </h1>
          <p className="mt-1 text-xs uppercase tracking-[0.3em] text-muted-foreground">Digital Service Card</p>
          {vehicle ? (
            <div className={cn("mt-4 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold", accent.chip, accent.text)}>
              <span className="size-1.5 rounded-full bg-current" />
              {statusText[next.status]}
            </div>
          ) : null}
        </header>

        {isLoading ? (
          <div className="space-y-4">
            <div className="h-40 animate-pulse rounded-3xl bg-card/60" />
            <div className="h-56 animate-pulse rounded-3xl bg-card/60" />
          </div>
        ) : !vehicle ? (
          <p className="surface-lux rounded-3xl p-8 text-center text-muted-foreground">لا توجد بيانات لهذه المركبة</p>
        ) : (
          <>
            {/* Vehicle hero */}
            <section className="surface-lux stat-rise relative overflow-hidden rounded-3xl p-6">
              <div className="red-gradient absolute -left-10 -top-10 size-32 rounded-full opacity-20 blur-2xl" />
              <div className="relative flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-muted-foreground">المركبة</p>
                  <p className="font-display text-2xl font-bold leading-tight">
                    {vehicle.brand} {vehicle.model}
                  </p>
                  <p className="text-sm text-muted-foreground">{vehicle.year ?? ""}</p>
                </div>
                <div className="rounded-2xl border border-primary/30 bg-primary/10 p-3">
                  <Car className="size-6 text-primary" />
                </div>
              </div>
              <div className="relative mt-4 inline-flex items-center gap-2 rounded-xl border border-border/70 bg-background/60 px-3 py-2">
                <span className="text-[10px] uppercase tracking-widest text-muted-foreground">Plate</span>
                <span className="font-mono text-lg font-bold tracking-widest" dir="ltr">
                  {vehicle.plate}
                </span>
              </div>
              <div className="relative mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-border/60 bg-card/60 p-3">
                  <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <User className="size-3.5" /> العميل
                  </p>
                  <p className="mt-1 truncate text-sm font-semibold">{data?.customer_name || "—"}</p>
                </div>
                <div className="rounded-2xl border border-border/60 bg-card/60 p-3">
                  <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <Gauge className="size-3.5" /> العداد
                  </p>
                  <p className="mt-1 font-mono text-sm font-semibold" dir="ltr">
                    {formatNumber(vehicle.mileage)} km
                  </p>
                </div>
              </div>
            </section>

            {/* Status ring */}
            <section className="surface-lux stat-rise rounded-3xl p-6 text-center">
              <div className="relative mx-auto" style={{ width: ringSize, height: ringSize }}>
                <svg width={ringSize} height={ringSize} className="-rotate-90">
                  <circle
                    cx={ringSize / 2}
                    cy={ringSize / 2}
                    r={radius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={10}
                    className="text-border/60"
                  />
                  <circle
                    cx={ringSize / 2}
                    cy={ringSize / 2}
                    r={radius}
                    fill="none"
                    stroke={accent.ring}
                    strokeWidth={10}
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={circumference * (1 - progress)}
                    style={{ transition: "stroke-dashoffset 900ms ease" }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <ShieldCheck className={cn("size-5", accent.text)} />
                  <p className="mt-1 font-mono text-xl font-bold" dir="ltr">
                    {next.kmLeft != null ? formatNumber(Math.max(0, next.kmLeft)) : "—"}
                  </p>
                  <p className="text-[11px] text-muted-foreground">كم متبقي</p>
                </div>
              </div>
              <p className={cn("font-display mt-4 text-lg font-bold", accent.text)}>{statusText[next.status]}</p>
              <div className="mt-3 grid grid-cols-2 gap-3 text-start">
                <div className={cn("rounded-2xl border p-3", accent.chip)}>
                  <p className="text-[11px] text-muted-foreground">التغيير القادم</p>
                  <p className="mt-1 font-mono text-sm font-semibold" dir="ltr">
                    {next.nextKm ? `${formatNumber(next.nextKm)} km` : "—"}
                  </p>
                </div>
                <div className={cn("rounded-2xl border p-3", accent.chip)}>
                  <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <CalendarClock className="size-3.5" /> التاريخ
                  </p>
                  <p className="mt-1 font-mono text-sm font-semibold" dir="ltr">
                    {next.nextDate ?? "—"}
                  </p>
                </div>
              </div>
              {next.kmPerDay ? (
                <p className="mt-3 text-xs text-muted-foreground">
                  معدل استخدامك: {formatNumber(Math.round(next.kmPerDay * 30))} كم شهرياً
                  {next.kmPerDaySource === "customer" ? " · محسوب من سجل سياراتك السابقة" : ""}
                  {next.isEstimated ? " · الموعد محسوب تقديرياً حسب استخدامك" : ""}
                </p>
              ) : null}
            </section>

            {/* Timeline */}
            <section className="surface-lux stat-rise rounded-3xl p-6">
              <h2 className="font-display mb-4 flex items-center gap-2 text-lg font-semibold">
                <Wrench className="size-4 text-primary" /> سجل الخدمات
                <span className="ms-auto rounded-full border border-border bg-card px-2.5 py-0.5 text-xs text-muted-foreground">
                  {services.length}
                </span>
              </h2>
              {services.length === 0 ? (
                <p className="text-sm text-muted-foreground">لا يوجد سجل خدمة بعد</p>
              ) : (
                <ol className="relative space-y-4 border-s border-border/70 ps-5">
                  {services.map((s, i) => (
                    <li key={s.id} className="relative">
                      <span
                        className={cn(
                          "absolute -start-[1.6rem] top-3 size-3 rounded-full border-2 border-background",
                          i === 0 ? "bg-primary shadow-[0_0_0_4px_color-mix(in_oklab,var(--primary)_25%,transparent)]" : "bg-muted-foreground/50",
                        )}
                      />
                      <div className="rounded-2xl border border-border/70 bg-card/70 p-4">
                        <div className="flex items-center justify-between text-sm font-semibold">
                          <span dir="ltr">{s.service_date}</span>
                          <span className="font-mono text-primary" dir="ltr">
                            {formatNumber(s.mileage)} km
                          </span>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] text-muted-foreground">
                          {[
                            s.oil_brand && `الزيت: ${s.oil_brand}`,
                            s.oil_viscosity && `اللزوجة: ${s.oil_viscosity}`,
                            s.oil_quantity ? `الكمية: ${s.oil_quantity} لتر` : null,
                            s.oil_filter_changed && "✓ فلتر زيت",
                            s.air_filter_changed && "✓ فلتر هواء",
                            s.cabin_filter_changed && "✓ فلتر مكيف",
                            s.fuel_filter_changed && "✓ فلتر بنزين",
                            s.mechanic && `الفني: ${s.mechanic}`,
                          ]
                            .filter(Boolean)
                            .map((chip) => (
                              <span key={String(chip)} className="rounded-full border border-border/60 bg-secondary/70 px-2.5 py-1">
                                {chip}
                              </span>
                            ))}
                        </div>
                        {s.notes ? <p className="mt-2 text-xs text-muted-foreground">{s.notes}</p> : null}
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </section>

            {/* Actions */}
            <section className="sticky bottom-4 grid grid-cols-2 gap-3">
              <a
                href={`tel:${data?.garage?.phone ?? ""}`}
                className="glass-panel hover-lift flex items-center justify-center gap-2 rounded-2xl p-4 text-sm font-semibold"
              >
                <Phone className="size-4 text-primary" /> اتصل بنا
              </a>
              <a
                href={data?.garage?.maps_url || "#"}
                target="_blank"
                rel="noreferrer"
                className="glass-panel hover-lift flex items-center justify-center gap-2 rounded-2xl p-4 text-sm font-semibold"
              >
                <MapPin className="size-4 text-primary" /> الموقع
              </a>
            </section>

            {data?.garage?.address ? (
              <p className="text-center text-xs text-muted-foreground">{data.garage.address}</p>
            ) : null}
          </>
        )}
      </main>
    </div>
  );
}
