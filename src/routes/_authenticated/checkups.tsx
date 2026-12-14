import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { MessageCircle, Stethoscope } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useServices, useSettings, useVehicles } from "@/lib/data";
import { buildCustomerRates, computeNext } from "@/lib/service-status";
import { whatsappLink } from "@/lib/reminders";
import { buildCheckupMessage, checkupDate, isCheckupDue, type CheckupStatus } from "@/lib/checkup";
import { Button } from "@/components/ui/button";
import { useQueryClient } from "@tanstack/react-query";

export const Route = createFileRoute("/_authenticated/checkups")({
  head: () => ({
    meta: [
      { title: "الفحص الدوري | Sabri Oil Services" },
      { name: "description", content: "العملاء المستحقين للفحص الدوري في منتصف المدة بين الصيانتين." },
      { property: "og:title", content: "الفحص الدوري | Sabri Oil Services" },
      { property: "og:description", content: "قائمة العملاء المستحقين للفحص الدوري مع رسالة واتساب جاهزة." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CheckupsPage,
});

const statusLabel: Record<CheckupStatus, string> = {
  pending: "لم يتم التواصل",
  sent: "تم إرسال الرسالة",
  visited: "تمت الزيارة",
};
const statusTone: Record<CheckupStatus, string> = {
  pending: "border-primary/40 bg-primary/10 text-primary",
  sent: "border-warning/40 bg-warning/10 text-warning",
  visited: "border-success/40 bg-success/10 text-success",
};

function CheckupsPage() {
  const qc = useQueryClient();
  const { data: vehicles } = useVehicles();
  const { data: services } = useServices();
  const { data: settings } = useSettings();
  const [filter, setFilter] = useState<CheckupStatus | "all">("all");

  const rows = useMemo(() => {
    const rates = buildCustomerRates(vehicles ?? [], services ?? []);
    return (vehicles ?? [])
      .map((v) => {
        const history = (services ?? []).filter((s) => s.vehicle_id === v.id);
        const last = history[0];
        if (!last) return null;
        const next = computeNext(v, last, history, rates.get(v.customer_id) ?? null);
        const due = checkupDate(last.service_date, next.nextDate);
        if (!isCheckupDue(due)) return null;
        return { vehicle: v, last, next, due: due!, status: (last.checkup_status as CheckupStatus) ?? "pending" };
      })
      .filter((r): r is NonNullable<typeof r> => !!r)
      .sort((a, b) => (a.due < b.due ? -1 : 1));
  }, [vehicles, services]);

  const shown = filter === "all" ? rows : rows.filter((r) => r.status === filter);

  async function setStatus(serviceId: string, status: CheckupStatus) {
    const { error } = await supabase
      .from("services")
      .update({ checkup_status: status, ...(status === "sent" ? { checkup_sent_at: new Date().toISOString() } : {}) })
      .eq("id", serviceId);
    if (error) { toast.error(error.message); return; }
    void qc.invalidateQueries({ queryKey: ["services"] });
  }

  function send(row: (typeof rows)[number]) {
    const msg = buildCheckupMessage(row.vehicle.customers?.full_name ?? "", settings?.name || "Sabri Oil Services");
    const link = whatsappLink(row.vehicle.customers?.whatsapp || row.vehicle.customers?.mobile, msg);
    if (!link) { toast.error("لا يوجد رقم هاتف لهذا الزبون"); return; }
    window.open(link, "_blank", "noopener");
    if (row.status === "pending") void setStatus(row.last.id, "sent");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display flex items-center gap-2 text-3xl font-bold">
            <Stethoscope className="size-7 text-primary" />
            العملاء المستحقين للفحص الدوري
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            يُحسب تلقائياً في منتصف المدة بين آخر صيانة وموعد الصيانة القادمة.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(["all", "pending", "sent", "visited"] as const).map((f) => (
            <Button key={f} size="sm" variant={filter === f ? "default" : "outline"} onClick={() => setFilter(f)}>
              {f === "all" ? `الكل (${rows.length})` : `${statusLabel[f]} (${rows.filter((r) => r.status === f).length})`}
            </Button>
          ))}
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="surface-lux rounded-2xl p-12 text-center text-muted-foreground">لا يوجد عملاء مستحقين حالياً</div>
      ) : (
        <div className="surface-lux overflow-x-auto rounded-2xl">
          <table className="w-full text-sm">
            <thead className="border-b border-border text-muted-foreground">
              <tr className="text-start">
                {["اسم الزبون", "رقم الهاتف", "نوع السيارة", "الموديل", "رقم اللوحة", "آخر صيانة", "الصيانة القادمة", "استحقاق الفحص", "الحالة", ""].map((h) => (
                  <th key={h} className="whitespace-nowrap p-3 text-start font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.vehicle.id} className="border-b border-border/50">
                  <td className="whitespace-nowrap p-3 font-semibold">{r.vehicle.customers?.full_name ?? "-"}</td>
                  <td className="whitespace-nowrap p-3" dir="ltr">{r.vehicle.customers?.mobile || r.vehicle.customers?.whatsapp || "-"}</td>
                  <td className="whitespace-nowrap p-3">{r.vehicle.brand}</td>
                  <td className="whitespace-nowrap p-3">{r.vehicle.model || "-"}{r.vehicle.year ? ` ${r.vehicle.year}` : ""}</td>
                  <td className="whitespace-nowrap p-3">
                    <Link to="/vehicles/$vehicleId" params={{ vehicleId: r.vehicle.id }} className="hover:text-primary">{r.vehicle.plate}</Link>
                  </td>
                  <td className="whitespace-nowrap p-3">{r.last.service_date}</td>
                  <td className="whitespace-nowrap p-3">{r.next.nextDate ?? "-"}</td>
                  <td className="whitespace-nowrap p-3 font-semibold text-primary">{r.due}</td>
                  <td className="p-3">
                    <select
                      value={r.status}
                      onChange={(e) => void setStatus(r.last.id, e.target.value as CheckupStatus)}
                      className={`rounded-lg border px-2 py-1 text-xs font-semibold ${statusTone[r.status]}`}
                    >
                      {(Object.keys(statusLabel) as CheckupStatus[]).map((k) => (
                        <option key={k} value={k} className="bg-background text-foreground">{statusLabel[k]}</option>
                      ))}
                    </select>
                  </td>
                  <td className="p-3">
                    <Button size="sm" className="whitespace-nowrap" onClick={() => send(r)}>
                      <MessageCircle className="size-4" /> إرسال رسالة واتساب
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
