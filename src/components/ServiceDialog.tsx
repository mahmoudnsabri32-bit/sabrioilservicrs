import { useState } from "react";
import { addMonths, format, parseISO } from "date-fns";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useSettings, useVehicles } from "@/lib/data";
import { oilSpecsFor } from "@/lib/vehicle-catalog";
import { consumeInventory } from "@/lib/inventory";
import { formatNumber, type Service } from "@/lib/service-status";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/VehicleDialog";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function ServiceDialog({
  service,
  vehicleId,
  trigger,
}: {
  service?: Service;
  vehicleId?: string;
  trigger: React.ReactNode;
}) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const { data: vehicles } = useVehicles();
  const { data: settings } = useSettings();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    vehicle_id: service?.vehicle_id ?? vehicleId ?? "",
    service_date: service?.service_date ?? format(new Date(), "yyyy-MM-dd"),
    mileage: service?.mileage?.toString() ?? "",
    oil_brand: service?.oil_brand ?? "",
    oil_viscosity: service?.oil_viscosity ?? "",
    oil_quantity: service?.oil_quantity?.toString() ?? "",
    oil_filter: service?.oil_filter ?? "",
    air_filter: service?.air_filter ?? "",
    cabin_filter: service?.cabin_filter ?? "",
    fuel_filter: service?.fuel_filter ?? "",
    oil_filter_changed: service?.oil_filter_changed ?? false,
    air_filter_changed: service?.air_filter_changed ?? false,
    cabin_filter_changed: service?.cabin_filter_changed ?? false,
    fuel_filter_changed: service?.fuel_filter_changed ?? false,
    coolant: service?.coolant ?? "",
    brake_fluid: service?.brake_fluid ?? "",
    transmission_oil: service?.transmission_oil ?? "",
    differential_oil: service?.differential_oil ?? "",
    mechanic: service?.mechanic ?? "",
    notes: service?.notes ?? "",
  });

  const vehicle = (vehicles ?? []).find((v) => v.id === form.vehicle_id);
  const specs = oilSpecsFor(vehicle?.brand ?? "", vehicle?.model ?? "");
  const intervalKm = vehicle?.interval_km ?? settings?.default_interval_km ?? 5000;
  const intervalMonths = vehicle?.interval_months ?? settings?.default_interval_months ?? 6;
  const nextKmPreview = (Number(form.mileage) || 0) + intervalKm;
  const nextDatePreview = form.service_date
    ? format(addMonths(parseISO(form.service_date), intervalMonths), "yyyy-MM-dd")
    : null;

  /** Pick a vehicle and auto-fill oil quantity + viscosity from the car catalog. */
  function pickVehicle(id: string) {
    const v = (vehicles ?? []).find((x) => x.id === id);
    const spec = oilSpecsFor(v?.brand ?? "", v?.model ?? "")[0];
    setForm((f) => ({
      ...f,
      vehicle_id: id,
      mileage: f.mileage || (v?.mileage ? String(v.mileage) : ""),
      oil_quantity: spec ? String(spec.litres) : f.oil_quantity,
      oil_viscosity: spec ? spec.viscosity : f.oil_viscosity,
    }));
  }

  function applySpec(litres: number, viscosity: string) {
    setForm((f) => ({ ...f, oil_quantity: String(litres), oil_viscosity: viscosity }));
  }



  async function save() {
    if (!form.vehicle_id) {
      toast.error(t("vehicles"));
      return;
    }
    setSaving(true);
    const mileage = Number(form.mileage) || 0;
    const payload = {
      vehicle_id: form.vehicle_id,
      service_date: form.service_date,
      mileage,
      oil_brand: form.oil_brand.slice(0, 60),
      oil_viscosity: form.oil_viscosity.slice(0, 30),
      oil_quantity: Number(form.oil_quantity) || 0,
      oil_filter: form.oil_filter.slice(0, 60),
      air_filter: form.air_filter.slice(0, 60),
      cabin_filter: form.cabin_filter.slice(0, 60),
      fuel_filter: form.fuel_filter.slice(0, 60),
      oil_filter_changed: form.oil_filter_changed,
      air_filter_changed: form.air_filter_changed,
      cabin_filter_changed: form.cabin_filter_changed,
      fuel_filter_changed: form.fuel_filter_changed,
      coolant: form.coolant.slice(0, 60),
      brake_fluid: form.brake_fluid.slice(0, 60),
      transmission_oil: form.transmission_oil.slice(0, 60),
      differential_oil: form.differential_oil.slice(0, 60),
      mechanic: form.mechanic.slice(0, 60),
      notes: form.notes.slice(0, 1000),
      next_km: mileage + intervalKm,
      next_date: format(addMonths(parseISO(form.service_date), intervalMonths), "yyyy-MM-dd"),
    };
    const { error } = service
      ? await supabase.from("services").update(payload).eq("id", service.id)
      : await supabase.from("services").insert(payload);
    if (!error && mileage > 0) {
      await supabase.from("vehicles").update({ mileage }).eq("id", form.vehicle_id);
    }
    if (!error && !service) {
      const low = await consumeInventory({
        oil_brand: payload.oil_brand,
        oil_viscosity: payload.oil_viscosity,
        oil_quantity: payload.oil_quantity,
        oil_filter: form.oil_filter_changed ? payload.oil_filter : "",
        air_filter: form.air_filter_changed ? payload.air_filter : "",
        cabin_filter: form.cabin_filter_changed ? payload.cabin_filter : "",
        fuel_filter: form.fuel_filter_changed ? payload.fuel_filter : "",
      });
      for (const item of low) {
        toast.warning(
          `${t("lowStockAlert")}: ${item.name}${item.variant ? ` ${item.variant}` : ""} — ${Number(item.quantity)} ${item.unit}`,
        );
      }
    }
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(t("save"));
    void qc.invalidateQueries();
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">{service ? t("edit") : t("addService")}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="grid gap-2 sm:col-span-2">
            <Label>{t("vehicles")}</Label>
            <Select value={form.vehicle_id} onValueChange={pickVehicle}>
              <SelectTrigger>
                <SelectValue placeholder={t("vehicles")} />
              </SelectTrigger>
              <SelectContent>
                {(vehicles ?? []).map((v) => (
                  <SelectItem key={v.id} value={v.id}>
                    {v.plate} — {v.brand} {v.model}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Field
            label={t("serviceDate")}
            type="date"
            value={form.service_date}
            onChange={(v) => setForm({ ...form, service_date: v })}
          />
          <Field label={t("mileage")} type="number" value={form.mileage} onChange={(v) => setForm({ ...form, mileage: v })} />
          <div className="grid gap-2">
            <Label>{t("oilBrand")}</Label>
            <Input
              list="oil-brands"
              value={form.oil_brand}
              onChange={(e) => setForm({ ...form, oil_brand: e.target.value })}
            />
            <datalist id="oil-brands">
              {(settings?.oil_brands ?? []).map((b) => (
                <option key={b} value={b} />
              ))}
            </datalist>
          </div>
          <Field label={t("viscosity")} value={form.oil_viscosity} onChange={(v) => setForm({ ...form, oil_viscosity: v })} />
          <Field
            label={t("quantity")}
            type="number"
            value={form.oil_quantity}
            onChange={(v) => setForm({ ...form, oil_quantity: v })}
          />
          {vehicle ? (
            <div className="rounded-xl border border-primary/30 bg-primary/5 p-3 text-sm sm:col-span-3">
              {specs.length > 0 ? (
                <>
                  <p className="font-semibold text-primary">
                    {vehicle.brand} {vehicle.model} — {t("oilCapacity")}: {specs[0]?.litres} {t("litre")} ·{" "}
                    {specs[0]?.viscosity}
                  </p>
                  {specs.length > 1 ? (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {specs.map((s) => (
                        <button
                          key={s.engine}
                          type="button"
                          onClick={() => applySpec(s.litres, s.viscosity)}
                          className="rounded-full border border-border px-3 py-1 text-xs transition-colors hover:border-primary hover:text-primary"
                        >
                          {s.engine} · {s.litres} {t("litre")} · {s.viscosity}
                        </button>
                      ))}
                    </div>
                  ) : null}
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {t("autoFilled")} — {t("catalogHint")}
                  </p>
                </>
              ) : (
                <p className="text-xs text-muted-foreground">{t("notInCatalog")}</p>
              )}
            </div>
          ) : null}

          <div className="grid gap-3 rounded-xl border border-border bg-secondary/30 p-3 sm:col-span-3 sm:grid-cols-2">
            <p className="text-sm font-semibold sm:col-span-2">{t("filtersChanged")}</p>
            <FilterRow
              label={t("oilFilter")}
              checked={form.oil_filter_changed}
              onCheck={(c) => setForm({ ...form, oil_filter_changed: c })}
              value={form.oil_filter}
              onChange={(v) => setForm({ ...form, oil_filter: v })}
            />
            <FilterRow
              label={t("airFilter")}
              checked={form.air_filter_changed}
              onCheck={(c) => setForm({ ...form, air_filter_changed: c })}
              value={form.air_filter}
              onChange={(v) => setForm({ ...form, air_filter: v })}
            />
            <FilterRow
              label={t("cabinFilter")}
              checked={form.cabin_filter_changed}
              onCheck={(c) => setForm({ ...form, cabin_filter_changed: c })}
              value={form.cabin_filter}
              onChange={(v) => setForm({ ...form, cabin_filter: v })}
            />
            <FilterRow
              label={t("fuelFilter")}
              checked={form.fuel_filter_changed}
              onCheck={(c) => setForm({ ...form, fuel_filter_changed: c })}
              value={form.fuel_filter}
              onChange={(v) => setForm({ ...form, fuel_filter: v })}
            />
          </div>
          <Field label={t("coolant")} value={form.coolant} onChange={(v) => setForm({ ...form, coolant: v })} />
          <Field label={t("brakeFluid")} value={form.brake_fluid} onChange={(v) => setForm({ ...form, brake_fluid: v })} />
          <Field
            label={t("transmissionOil")}
            value={form.transmission_oil}
            onChange={(v) => setForm({ ...form, transmission_oil: v })}
          />
          <Field
            label={t("differentialOil")}
            value={form.differential_oil}
            onChange={(v) => setForm({ ...form, differential_oil: v })}
          />
          <Field label={t("mechanic")} value={form.mechanic} onChange={(v) => setForm({ ...form, mechanic: v })} />
          <div className="grid gap-2 sm:col-span-3">
            <Label>{t("notes")}</Label>
            <Textarea value={form.notes} maxLength={1000} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          {form.vehicle_id ? (
            <div className="rounded-xl border border-primary/25 bg-primary/5 p-3 text-sm sm:col-span-3">
              <p className="font-semibold text-primary">{t("nextService")}</p>
              <p className="mt-1 font-medium" dir="ltr">
                {formatNumber(nextKmPreview)} {t("km")} · {nextDatePreview ?? "—"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {t("intervalKm")}: {formatNumber(intervalKm)} {t("km")}
              </p>
            </div>
          ) : null}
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

function FilterRow({
  label,
  checked,
  onCheck,
  value,
  onChange,
}: {
  label: string;
  checked: boolean;
  onCheck: (checked: boolean) => void;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-border bg-background/50 p-2.5">
      <Checkbox checked={checked} onCheckedChange={(c) => onCheck(c === true)} />
      <span className="min-w-24 text-sm font-medium">{label}</span>
      <Input
        className="h-8 flex-1"
        placeholder={label}
        value={value}
        disabled={!checked}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
