import { createFileRoute, useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CalendarClock, Car, Gauge, MapPin, MessageCircle, Phone, ShieldCheck, User, Wrench } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { computeNext, formatNumber, type Service, type Vehicle } from "@/lib/service-status";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { whatsappLink } from "@/lib/reminders";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/BrandLogo";

export const Route = createFileRoute("/v/$vehicleId")({
  ssr: false,
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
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
  const { t } = useI18n();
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
    normal: t("serviceHealthy"),
    soon: t("dueSoon"),
    overdue: t("overdueStatus"),
    unknown: t("noData"),
  };

  const accent =
    next.status === "overdue"
      ? { text: "text-destructive", ring: "var(--destructive)", chip: "border-destructive/40 bg-destructive/10" }
      : next.status === "soon"
        ? { text: "text-warning", ring: "var(--warning)", chip: "border-warning/40 bg-warning/10" }
        : next.status === "normal"
          ? { text: "text-success", ring: "var(--success)", chip: "border-success/40 bg-success/10" }
          : { text: "text-muted-foreground", ring: "var(--muted-foreground)", chip: "border-border bg-card" };

  const intervalKm = vehicle?.interval_km ?? 5000;
  const progress =
    next.kmLeft == null ? 0 : Math.max(0, Math.min(1, 1 - next.kmLeft / Math.max(1, intervalKm)));
  const ringSize = 148;
  const radius = 64;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="relative min-h-screen bg-background px-4 pb-10 pt-8">
      <div className="carbon-panel absolute inset-x-0 top-0 h-96" aria-hidden />
      <main className="relative mx-auto w-full max-w-md space-y-5">
        <header className="pb-5 text-center text-carbon-foreground">
          <BrandLogo className="mx-auto mb-4 size-36" />
          <h1 className="font-display text-3xl font-black">{data?.garage?.name || t("appName")}</h1>
          <p className="mt-2 text-sm text-carbon-foreground/75">{t("smartCardTitle")}</p>
          {vehicle ? (
            <div className={cn("mt-4 inline-flex items-center gap-2 rounded-full bg-logo-badge px-4 py-2 text-xs font-semibold text-overlay")}>
              <span className={cn("size-1.5 rounded-full bg-current", accent.text)} />{statusText[next.status]}
            </div>
          ) : null}
        </header>

        {isLoading ? (
          <div className="space-y-4">
            <div className="h-40 animate-pulse rounded-lg bg-card/60" />
            <div className="h-56 animate-pulse rounded-lg bg-card/60" />
          </div>
        ) : !vehicle ? (
          <p className="surface-lux rounded-lg p-8 text-center text-muted-foreground">{t("noData")}</p>
        ) : (
          <>
            {/* Vehicle hero */}
            <section className="surface-lux relative overflow-hidden rounded-lg p-6">
              <div className="relative flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-muted-foreground">{t("vehicles")}</p>
                  <p className="font-display text-2xl font-bold leading-tight">
                    {vehicle.brand} {vehicle.model}
                  </p>
                  <p className="text-sm text-muted-foreground">{vehicle.year ?? ""}</p>
                </div>
                <div className="rounded-2xl border border-primary/30 bg-primary/10 p-3">
                  <Car className="size-6 text-primary" />
                </div>
              </div>
              <div className="relative mt-4 flex items-center justify-center gap-3 rounded-lg border-2 border-foreground bg-secondary px-4 py-3">
                <span className="text-[10px] uppercase tracking-widest text-muted-foreground">{t("plate")}</span>
                <span className="min-w-0 break-all font-mono text-3xl font-bold" dir="ltr">
                  {vehicle.plate}
                </span>
              </div>
              <div className="relative mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-border/60 bg-card/60 p-3">
                  <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <User className="size-3.5" /> {t("customer")}
                  </p>
                  <p className="mt-1 truncate text-sm font-semibold">{data?.customer_name || "—"}</p>
                </div>
                <div className="rounded-2xl border border-border/60 bg-card/60 p-3">
                  <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <Gauge className="size-3.5" /> {t("mileage")}
                  </p>
                  <p className="mt-1 font-mono text-sm font-semibold" dir="ltr">
                    {formatNumber(vehicle.mileage)} km
                  </p>
                </div>
              </div>
            </section>

            {/* Status ring */}
            <section className="surface-lux rounded-lg p-6 text-center">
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
                  <p className="text-[11px] text-muted-foreground">{t("remainingKm")}</p>
                </div>
              </div>
              <p className={cn("font-display mt-4 text-lg font-bold", accent.text)}>{statusText[next.status]}</p>
              <div className="mt-3 grid grid-cols-2 gap-3 text-start">
                <div className={cn("rounded-2xl border p-3", accent.chip)}>
                  <p className="text-[11px] text-muted-foreground">{t("nextService")}</p>
                  <p className="mt-1 font-mono text-sm font-semibold" dir="ltr">
                    {next.nextKm ? `${formatNumber(next.nextKm)} km` : "—"}
                  </p>
                </div>
                <div className={cn("rounded-2xl border p-3", accent.chip)}>
                  <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <CalendarClock className="size-3.5" /> {t("serviceDate")}
                  </p>
                  <p className="mt-1 font-mono text-sm font-semibold" dir="ltr">
                    {next.nextDate ?? "—"}
                  </p>
                </div>
              </div>
              {next.kmPerDay ? (
                <p className="mt-3 text-xs text-muted-foreground">
                  {t("usageRate")}: {formatNumber(Math.round(next.kmPerDay * 30))} {t("kmPerMonth")}
                  {next.kmPerDaySource === "customer" ? ` · ${t("fromCustomerHistory")}` : ""}
                  {next.isEstimated ? ` · ${t("estimateNote")}` : ""}
                </p>
              ) : null}
            </section>

            {/* Timeline */}
            <section className="surface-lux rounded-lg p-6">
              <h2 className="font-display mb-4 flex items-center gap-2 text-lg font-semibold">
                <Wrench className="size-4 text-primary" /> {t("history")}
                <span className="ms-auto rounded-full border border-border bg-card px-2.5 py-0.5 text-xs text-muted-foreground">
                  {services.length}
                </span>
              </h2>
              {services.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t("noServiceHistory")}</p>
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
                            s.oil_brand && `${t("oilBrand")}:  ${s.oil_brand}`,
                            s.oil_viscosity && `${t("viscosity")}:  ${s.oil_viscosity}`,
                            s.oil_quantity ? `${t("quantity")}: ${s.oil_quantity} ${t("litre")}` : null,
                            s.oil_filter_changed && `✓ ${t("oilFilter")}`,
                            s.air_filter_changed && `✓ ${t("airFilter")}`,
                            s.cabin_filter_changed && `✓ ${t("cabinFilter")}`,
                            s.fuel_filter_changed && `✓ ${t("fuelFilter")}`,
                            s.mechanic && `${t("mechanic")}:  ${s.mechanic}`,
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
            <section className="flex flex-wrap gap-3">
              {data?.garage?.whatsapp && whatsappLink(data.garage.whatsapp, `${t("bookingMessage")} ${vehicle.plate}`) ? (
                <Button asChild size="lg" className="h-12 flex-1">
                  <a href={whatsappLink(data.garage.whatsapp, `${t("bookingMessage")} ${vehicle.plate}`) ?? ""} target="_blank" rel="noreferrer"><MessageCircle />{t("bookWhatsapp")}</a>
                </Button>
              ) : null}
              {data?.garage?.phone ? (
                <Button asChild size="lg" variant="outline" className="h-12 flex-1"><a href={`tel:${data.garage.phone}`}><Phone />{t("call")}</a></Button>
              ) : null}
              {data?.garage?.maps_url ? (
                <Button asChild size="lg" variant="outline" className="h-12 flex-1"><a href={data.garage.maps_url} target="_blank" rel="noreferrer"><MapPin />{t("location")}</a></Button>
              ) : null}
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
