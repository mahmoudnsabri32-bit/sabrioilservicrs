import { useState } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCustomers, useSettings, uploadImage } from "@/lib/data";
import { modelsForBrand, oilSpecsFor, vehicleCatalog } from "@/lib/vehicle-catalog";
import { buildWelcomeMessage, whatsappLink } from "@/lib/reminders";
import type { Vehicle } from "@/lib/service-status";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const FUELS = ["بنزين", "ديزل", "هايبرد", "كهرباء"];

export function VehicleDialog({
  vehicle,
  customerId,
  trigger,
}: {
  vehicle?: Vehicle;
  customerId?: string;
  trigger: React.ReactNode;
}) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const { data: customers } = useCustomers();
  const { data: settings } = useSettings();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [form, setForm] = useState({
    customer_id: vehicle?.customer_id ?? customerId ?? "",
    brand: vehicle?.brand ?? "",
    model: vehicle?.model ?? "",
    year: vehicle?.year?.toString() ?? "",
    plate: vehicle?.plate ?? "",
    vin: vehicle?.vin ?? "",
    mileage: vehicle?.mileage?.toString() ?? "0",
    fuel_type: vehicle?.fuel_type ?? "بنزين",
    interval_km: (vehicle?.interval_km ?? settings?.default_interval_km ?? 5000).toString(),
    interval_months: (vehicle?.interval_months ?? settings?.default_interval_months ?? 6).toString(),
  });

  const specs = oilSpecsFor(form.brand, form.model);



  async function save() {
    if (!form.customer_id || !form.brand.trim() || !form.plate.trim()) {
      toast.error(`${t("customer")} / ${t("brand")} / ${t("plate")}`);
      return;
    }
    setSaving(true);
    try {
      let image_url = vehicle?.image_url ?? null;
      if (file) image_url = await uploadImage(file, "vehicles");
      const payload = {
        customer_id: form.customer_id,
        brand: form.brand.trim().slice(0, 60),
        model: form.model.trim().slice(0, 60),
        year: form.year ? Number(form.year) : null,
        plate: form.plate.trim().slice(0, 30),
        vin: form.vin.trim().slice(0, 40),
        mileage: Number(form.mileage) || 0,
        fuel_type: form.fuel_type,
        interval_km: Number(form.interval_km) || 5000,
        interval_months: Number(form.interval_months) || 6,
        image_url,
      };
      if (vehicle) {
        const { error } = await supabase.from("vehicles").update(payload).eq("id", vehicle.id);
        if (error) throw error;
        toast.success(t("save"));
      } else {
        const { data: created, error } = await supabase.from("vehicles").insert(payload).select("id").single();
        if (error) throw error;
        const cust = (customers ?? []).find((c) => c.id === form.customer_id);
        const msg = buildWelcomeMessage({
          customerName: cust?.full_name ?? "",
          vehicleLabel: `${payload.brand} ${payload.model}`.trim(),
          plate: payload.plate,
          cardUrl: `${window.location.origin}/v/${created.id}`,
          settings: settings ?? null,
        });
        const link = whatsappLink(cust?.whatsapp || cust?.mobile, msg);
        toast.success(t("save"), {
          action: link
            ? { label: t("sendWelcome"), onClick: () => window.open(link, "_blank", "noopener") }
            : undefined,
          duration: 10000,
        });
      }
      void qc.invalidateQueries();
      setOpen(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">{vehicle ? t("edit") : t("addVehicle")}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2 sm:col-span-2">
            <Label>{t("customer")}</Label>
            <Select value={form.customer_id} onValueChange={(v) => setForm({ ...form, customer_id: v })}>
              <SelectTrigger>
                <SelectValue placeholder={t("customer")} />
              </SelectTrigger>
              <SelectContent>
                {(customers ?? []).map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.full_name} — {c.mobile}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label>{t("brand")}</Label>
            <Input
              list="veh-brands"
              value={form.brand}
              onChange={(e) => setForm({ ...form, brand: e.target.value, model: "" })}
            />
            <datalist id="veh-brands">
              {vehicleCatalog.map((b) => (
                <option key={b.brand} value={b.brand}>
                  {b.ar}
                </option>
              ))}
            </datalist>
          </div>
          <div className="grid gap-2">
            <Label>{t("model")}</Label>
            <Input list="veh-models" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} />
            <datalist id="veh-models">
              {modelsForBrand(form.brand).map((m) => (
                <option key={m.model} value={m.model}>
                  {m.ar}
                </option>
              ))}
            </datalist>
          </div>
          <Field label={t("year")} value={form.year} type="number" onChange={(v) => setForm({ ...form, year: v })} />
          <Field label={t("plate")} value={form.plate} onChange={(v) => setForm({ ...form, plate: v })} />
          <Field label={t("vin")} value={form.vin} onChange={(v) => setForm({ ...form, vin: v })} />
          <Field label={t("mileage")} value={form.mileage} type="number" onChange={(v) => setForm({ ...form, mileage: v })} />
          {specs[0] ? (
            <div className="rounded-xl border border-primary/30 bg-primary/5 p-3 text-sm sm:col-span-2">
              <p className="font-semibold text-primary">
                {t("oilCapacity")}: {specs[0].litres} {t("litre")} · {specs[0].viscosity}

              </p>
              {specs.length > 1 ? (
                <p className="mt-1 text-xs text-muted-foreground">
                  {specs.map((s) => `${s.engine}: ${s.litres} ${t("litre")} (${s.viscosity})`).join(" · ")}
                </p>
              ) : null}
              <p className="mt-1 text-[11px] text-muted-foreground">{t("catalogHint")}</p>
            </div>
          ) : null}

          <div className="grid gap-2">
            <Label>{t("fuelType")}</Label>
            <Select value={form.fuel_type} onValueChange={(v) => setForm({ ...form, fuel_type: v })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FUELS.map((f) => (
                  <SelectItem key={f} value={f}>
                    {f}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Field
            label={t("intervalKm")}
            value={form.interval_km}
            type="number"
            hint={t("intervalKmHint")}
            onChange={(v) => setForm({ ...form, interval_km: v })}
          />
          <Field
            label={t("intervalMonths")}
            value={form.interval_months}
            type="number"
            onChange={(v) => setForm({ ...form, interval_months: v })}
          />
          <div className="grid gap-2 sm:col-span-2">
            <Label>{t("image")}</Label>
            <Input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            {t("cancel")}
          </Button>
          <Button onClick={save} disabled={saving}>
            {t("save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function Field({
  label,
  value,
  onChange,
  type = "text",
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  hint?: string;
}) {
  return (
    <div className="grid gap-2">
      <Label>{label}</Label>
      <Input type={type} value={value} onChange={(e) => onChange(e.target.value)} />
      {hint ? <p className="text-xs leading-5 text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
