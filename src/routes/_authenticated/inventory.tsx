import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Boxes, Minus, Package, Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n, type TKey } from "@/lib/i18n";
import { useSettings } from "@/lib/data";
import { inventoryKinds, isLowStock, useInventory, type InventoryItem, type InventoryKind } from "@/lib/inventory";
import { DeleteButton } from "@/components/CustomerDialog";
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
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/inventory")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "المخزون | Sabri Oil Services" },
      { name: "description", content: "إدارة مخزون الزيوت والفلاتر مع خصم تلقائي عند الخدمة وتنبيه عند نفاد الكمية." },
      { property: "og:title", content: "المخزون | Sabri Oil Services" },
      { property: "og:description", content: "تتبع كميات الزيوت والفلاتر وتنبيهات المخزون المنخفض." },
    ],
  }),
  component: InventoryPage,
});

export const kindLabelKey: Record<InventoryKind, TKey> = {
  oil: "kindOil",
  oil_filter: "kindOilFilter",
  air_filter: "kindAirFilter",
  cabin_filter: "kindCabinFilter",
  fuel_filter: "kindFuelFilter",
  other: "kindOther",
};

function InventoryPage() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const { data: items } = useInventory();
  const [filter, setFilter] = useState<"all" | InventoryKind>("all");

  const list = useMemo(
    () => (items ?? []).filter((i) => filter === "all" || i.kind === filter),
    [items, filter],
  );
  const low = (items ?? []).filter(isLowStock);

  async function adjust(item: InventoryItem, delta: number) {
    const next = Math.max(0, Number(item.quantity) + delta);
    const { error } = await supabase.from("inventory_items").update({ quantity: next }).eq("id", item.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    void qc.invalidateQueries({ queryKey: ["inventory"] });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display flex items-center gap-2 text-3xl font-bold">
            <Boxes className="size-7 text-primary" />
            {t("inventory")}
          </h1>
          <p className="text-sm text-muted-foreground">{t("inventoryDesc")}</p>
        </div>
        <ItemDialog trigger={<Button className=""><Plus className="size-4" />{t("addItem")}</Button>} />
      </div>

      {low.length > 0 ? (
        <div className="flex items-start gap-3 rounded-2xl border border-primary/40 bg-primary/10 p-4">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-primary" />
          <div className="text-sm">
            <p className="font-semibold">{t("lowStockAlert")}</p>
            <p className="mt-1 text-muted-foreground">
              {low.map((i) => `${i.name}${i.variant ? ` ${i.variant}` : ""} (${i.quantity})`).join(" · ")}
            </p>
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {(["all", ...inventoryKinds] as const).map((k) => (
          <button
            key={k}
            onClick={() => setFilter(k)}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm transition-colors",
              filter === k ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            {k === "all" ? t("allItems") : t(kindLabelKey[k])}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {list.length === 0 ? (
          <p className="col-span-full py-16 text-center text-sm text-muted-foreground">{t("noData")}</p>
        ) : (
          list.map((item) => {
            const lowItem = isLowStock(item);
            return (
              <div
                key={item.id}
                className={cn(
                  "surface-lux rounded-2xl p-5",
                  lowItem && "border-primary/40 ring-1 ring-primary/20",
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-display text-lg font-bold">{item.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {t(kindLabelKey[item.kind])}
                      {item.variant ? ` · ${item.variant}` : ""}
                    </p>
                  </div>
                  <Package className={cn("size-5", lowItem ? "text-primary" : "text-muted-foreground/50")} />
                </div>

                <div className="mt-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-display text-3xl font-bold">
                      {Number(item.quantity)}
                      <span className="ms-1 text-xs font-normal text-muted-foreground">{item.unit}</span>
                    </p>
                    <span
                      className={cn(
                        "mt-1 inline-block rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                        Number(item.quantity) <= 0
                          ? "border-primary/40 bg-primary/15 text-primary"
                          : lowItem
                            ? "border-warning/40 bg-warning/15 text-warning"
                            : "border-success/40 bg-success/15 text-success",
                      )}
                    >
                      {Number(item.quantity) <= 0 ? t("outOfStock") : lowItem ? t("lowStock") : t("inStock")}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button variant="outline" size="icon" onClick={() => void adjust(item, -1)}>
                      <Minus className="size-4" />
                    </Button>
                    <Button variant="outline" size="icon" onClick={() => void adjust(item, 1)}>
                      <Plus className="size-4" />
                    </Button>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                  <span className="text-xs text-muted-foreground">
                    {t("lowThreshold")}: {Number(item.low_threshold)}
                  </span>
                  <div className="flex gap-1">
                    <ItemDialog item={item} trigger={<Button variant="ghost" size="sm">{t("edit")}</Button>} />
                    <DeleteButton table="inventory_items" id={item.id} label={t("delete")} />
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

function ItemDialog({ item, trigger }: { item?: InventoryItem; trigger: React.ReactNode }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const { data: settings } = useSettings();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    kind: (item?.kind ?? "oil") as InventoryKind,
    name: item?.name ?? "",
    variant: item?.variant ?? "",
    unit: item?.unit ?? "",
    quantity: item?.quantity?.toString() ?? "0",
    low_threshold: item?.low_threshold?.toString() ?? "3",
  });

  const suggestions = form.kind === "oil" ? (settings?.oil_brands ?? []) : (settings?.filter_brands ?? []);

  async function save() {
    if (!form.name.trim()) {
      toast.error(t("itemName"));
      return;
    }
    setSaving(true);
    const payload = {
      kind: form.kind,
      name: form.name.trim().slice(0, 60),
      variant: form.variant.trim().slice(0, 40),
      unit: form.unit.trim().slice(0, 20) || (form.kind === "oil" ? "لتر" : "قطعة"),
      quantity: Number(form.quantity) || 0,
      low_threshold: Number(form.low_threshold) || 3,
    };
    const { error } = item
      ? await supabase.from("inventory_items").update(payload).eq("id", item.id)
      : await supabase.from("inventory_items").insert(payload);
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(t("save"));
    void qc.invalidateQueries({ queryKey: ["inventory"] });
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">{item ? t("edit") : t("addItem")}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2 sm:col-span-2">
            <Label>{t("itemKind")}</Label>
            <Select value={form.kind} onValueChange={(v) => setForm({ ...form, kind: v as InventoryKind })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {inventoryKinds.map((k) => (
                  <SelectItem key={k} value={k}>
                    {t(kindLabelKey[k])}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2 sm:col-span-2">
            <Label>{t("itemName")}</Label>
            <Input
              list="inv-suggestions"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <datalist id="inv-suggestions">
              {suggestions.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </div>
          <div className="grid gap-2">
            <Label>{t("itemVariant")}</Label>
            <Input value={form.variant} onChange={(e) => setForm({ ...form, variant: e.target.value })} />
          </div>
          <div className="grid gap-2">
            <Label>{t("itemUnit")}</Label>
            <Input value={form.unit} placeholder={form.kind === "oil" ? "لتر" : "قطعة"} onChange={(e) => setForm({ ...form, unit: e.target.value })} />
          </div>
          <div className="grid gap-2">
            <Label>{t("itemQty")}</Label>
            <Input type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
          </div>
          <div className="grid gap-2">
            <Label>{t("lowThreshold")}</Label>
            <Input
              type="number"
              value={form.low_threshold}
              onChange={(e) => setForm({ ...form, low_threshold: e.target.value })}
            />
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
