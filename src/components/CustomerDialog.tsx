import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSettings } from "@/lib/data";
import { PhoneInput } from "@/components/PhoneInput";
import { buildWelcomeMessage, whatsappLink } from "@/lib/reminders";
import { Customer } from "@/lib/service-status";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useQueryClient } from "@tanstack/react-query";

export function CustomerDialog({
  customer,
  trigger,
}: {
  customer?: Customer;
  trigger: React.ReactNode;
}) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    full_name: customer?.full_name ?? "",
    mobile: customer?.mobile ?? "",
    whatsapp: customer?.whatsapp ?? "",
    notes: customer?.notes ?? "",
  });

  async function save() {
    if (!form.full_name.trim()) {
      toast.error(t("fullName"));
      return;
    }
    setSaving(true);
    const payload = {
      full_name: form.full_name.trim().slice(0, 120),
      mobile: form.mobile.trim().slice(0, 30),
      whatsapp: (form.whatsapp || form.mobile).trim().slice(0, 30),
      notes: form.notes.trim().slice(0, 1000),
    };
    const { error } = customer
      ? await supabase.from("customers").update(payload).eq("id", customer.id)
      : await supabase.from("customers").insert(payload);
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
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">{customer ? t("edit") : t("addCustomer")}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label>{t("fullName")}</Label>
            <Input value={form.full_name} maxLength={120} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label>{t("mobile")}</Label>
              <PhoneInput value={form.mobile} onChange={(v) => setForm({ ...form, mobile: v })} />
            </div>
            <div className="grid gap-2">
              <Label>{t("whatsapp")}</Label>
              <PhoneInput value={form.whatsapp} onChange={(v) => setForm({ ...form, whatsapp: v })} />
            </div>
          </div>
          <div className="grid gap-2">
            <Label>{t("notes")}</Label>
            <Textarea value={form.notes} maxLength={1000} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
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

export function WelcomeButton({
  customer,
  vehicle,
}: {
  customer: Pick<Customer, "full_name" | "mobile" | "whatsapp">;
  vehicle?: { id: string; brand: string; model: string; plate: string } | undefined;
}) {
  const { t } = useI18n();
  const { data: settings } = useSettings();
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => {
        if (!vehicle) {
          toast.error(t("welcomeNeedsVehicle"));
          return;
        }
        const url = `${window.location.origin}/v/${vehicle.id}`;
        const msg = buildWelcomeMessage({
          customerName: customer.full_name,
          vehicleLabel: `${vehicle.brand} ${vehicle.model}`.trim(),
          plate: vehicle.plate,
          cardUrl: url,
          settings: settings ?? null,
        });
        const link = whatsappLink(customer.whatsapp || customer.mobile, msg);
        if (!link) {
          toast.error(t("noPhone"));
          return;
        }
        window.open(link, "_blank", "noopener");
      }}
    >
      <MessageCircle className="size-3.5" />
      {t("welcome")}
    </Button>
  );
}

export function DeleteButton({ table, id, label }: { table: "customers" | "vehicles" | "services" | "inventory_items"; id: string; label: string }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  return (
    <Button
      variant="ghost"
      size="sm"
      className="text-primary hover:bg-primary/10"
      onClick={async () => {
        if (!window.confirm(label)) return;
        const { error } = await supabase.from(table).delete().eq("id", id);
        if (error) {
          toast.error(error.message);
          return;
        }
        void qc.invalidateQueries();
        if (table === "vehicles") void navigate({ to: "/vehicles" });
      }}
    >
      {label}
    </Button>
  );
}
