import { useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { format } from "date-fns";
import { BellRing, CalendarClock, Car, Check, MessageCircle, PhoneOff } from "lucide-react";
import { toast } from "sonner";
import { logReminder, useReminderLogs, useServices, useSettings, useVehicles } from "@/lib/data";
import { buildCustomerRates, computeNext, formatNumber, statusTone } from "@/lib/service-status";
import { buildReminderMessage, isDue, whatsappLink } from "@/lib/reminders";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { useQueryClient } from "@tanstack/react-query";

export const Route = createFileRoute("/_authenticated/reminders")({
  head: () => ({
    meta: [
      { title: "التنبيهات | Sabri Oil Services" },
      {
        name: "description",
        content: "تنبيه تلقائي قبل الموعد التقديري لتغيير الزيت مع إرسال رسالة واتساب جاهزة للعميل.",
      },
      { property: "og:title", content: "التنبيهات | Sabri Oil Services" },
      { property: "og:description", content: "متابعة العملاء الذين اقترب موعد صيانتهم وإرسال تذكير واتساب." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RemindersPage,
});

function RemindersPage() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const { data: vehicles } = useVehicles();
  const { data: services } = useServices();
  const { data: settings } = useSettings();
  const { data: logs } = useReminderLogs();

  const daysBefore = settings?.reminder_days_before ?? 7;

  const rows = useMemo(() => {
    const rates = buildCustomerRates(vehicles ?? [], services ?? []);
    const list = (vehicles ?? []).map((v) => {
      const history = (services ?? []).filter((s) => s.vehicle_id === v.id);
      const next = computeNext(v, history[0] ?? null, history, rates.get(v.customer_id) ?? null);
      const lastLog = (logs ?? []).find((l) => l.vehicle_id === v.id) ?? null;
      return { vehicle: v, next, lastLog };
    });
    return list
      .filter((r) => isDue(r.next, daysBefore))
      .sort((a, b) => (a.next.daysLeft ?? 0) - (b.next.daysLeft ?? 0));
  }, [vehicles, services, logs, daysBefore]);

  async function send(row: (typeof rows)[number]) {
    const message = buildReminderMessage(
      { vehicle: row.vehicle, customerName: row.vehicle.customers?.full_name ?? "", next: row.next },
      settings,
    );
    const link = whatsappLink(row.vehicle.customers?.whatsapp || row.vehicle.customers?.mobile, message);
    if (!link) {
      toast.error(t("noPhone"));
      return;
    }
    window.open(link, "_blank", "noopener");
    try {
      await logReminder({ vehicle_id: row.vehicle.id, message, due_date: row.next.nextDate });
      void qc.invalidateQueries({ queryKey: ["reminder_logs"] });
      toast.success(t("reminderSent"));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Error");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display flex items-center gap-2 text-3xl font-bold">
            <BellRing className="size-7 text-primary" />
            {t("reminders")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("remindersDesc")} ({daysBefore} {t("daysBeforeShort")})
          </p>
        </div>
        <span className="rounded-xl border border-primary/40 bg-primary/10 px-3 py-1.5 text-sm font-semibold text-primary">
          {rows.length} {t("results")}
        </span>
      </div>

      {rows.length === 0 ? (
        <div className="surface-lux rounded-2xl p-12 text-center text-muted-foreground">{t("noReminders")}</div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {rows.map((row) => {
            const message = buildReminderMessage(
              { vehicle: row.vehicle, customerName: row.vehicle.customers?.full_name ?? "", next: row.next },
              settings,
            );
            const hasPhone = !!(row.vehicle.customers?.whatsapp || row.vehicle.customers?.mobile);
            return (
              <div key={row.vehicle.id} className="surface-lux space-y-3 rounded-2xl p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Link
                      to="/vehicles/$vehicleId"
                      params={{ vehicleId: row.vehicle.id }}
                      className="font-display flex items-center gap-2 text-lg font-semibold hover:text-primary"
                    >
                      <Car className="size-4 text-primary" />
                      {row.vehicle.brand} {row.vehicle.model}
                    </Link>
                    <p className="text-sm text-muted-foreground">
                      {row.vehicle.plate} · {row.vehicle.customers?.full_name ?? "-"}
                    </p>
                  </div>
                  <span
                    className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${statusTone[row.next.status]}`}
                  >
                    {row.next.status === "overdue" ? t("overdueStatus") : t("dueSoon")}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <Info label={t("nextService")} value={row.next.nextDate ?? "-"} />
                  <Info label={t("km")} value={formatNumber(row.next.nextKm)} />
                  <Info
                    label={t("usageRate")}
                    value={row.next.kmPerDay ? `${Math.round(row.next.kmPerDay * 30)} ${t("kmPerMonth")}` : "-"}
                  />
                </div>

                <pre className="max-h-32 overflow-auto whitespace-pre-wrap rounded-xl border border-border bg-secondary/60 p-3 text-xs leading-relaxed text-muted-foreground">
                  {message}
                </pre>

                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    {row.lastLog ? (
                      <>
                        <Check className="size-3.5 text-success" />
                        {t("lastReminder")}: {format(new Date(row.lastLog.sent_at), "yyyy-MM-dd")}
                      </>
                    ) : (
                      <>
                        <CalendarClock className="size-3.5" />
                        {t("notSentYet")}
                      </>
                    )}
                  </span>
                  <Button size="sm" className="glow-red" onClick={() => void send(row)} disabled={!hasPhone}>
                    {hasPhone ? <MessageCircle className="size-4" /> : <PhoneOff className="size-4" />}
                    {t("sendWhatsapp")}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-secondary/40 p-2">
      <p className="text-[10px] text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-sm font-semibold">{value}</p>
    </div>
  );
}
