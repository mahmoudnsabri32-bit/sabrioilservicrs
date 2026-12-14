import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Save, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { uploadImage, useSettings } from "@/lib/data";
import { useI18n } from "@/lib/i18n";
import { DEFAULT_REMINDER_TEMPLATE, DEFAULT_WELCOME_TEMPLATE } from "@/lib/reminders";
import { useTheme } from "@/components/AppShell";
import { StorageImage } from "@/components/StorageImage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "الإعدادات | Sabri Oil Services" },
      { name: "description", content: "بيانات المركز، الشعار، أنواع الزيوت والفلاتر وفترات الصيانة الافتراضية." },
      { property: "og:title", content: "الإعدادات | Sabri Oil Services" },
      { property: "og:description", content: "تخصيص هوية المركز وإعدادات الصيانة الافتراضية." },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { t, lang, setLang } = useI18n();
  const { dark, toggle } = useTheme();
  const { data: settings } = useSettings();
  const qc = useQueryClient();
  const [saving, setSaving] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    whatsapp: "",
    address: "",
    maps_url: "",
    default_interval_km: "5000",
    default_interval_months: "6",
    oil_brands: [] as string[],
    filter_brands: [] as string[],
    reminder_days_before: "7",
    reminder_template: "",
    welcome_template: "",
  });

  useEffect(() => {
    if (!settings) return;
    setForm({
      name: settings.name ?? "",
      phone: settings.phone ?? "",
      whatsapp: settings.whatsapp ?? "",
      address: settings.address ?? "",
      maps_url: settings.maps_url ?? "",
      default_interval_km: String(settings.default_interval_km ?? 5000),
      default_interval_months: String(settings.default_interval_months ?? 6),
      oil_brands: settings.oil_brands ?? [],
      filter_brands: settings.filter_brands ?? [],
      reminder_days_before: String(settings.reminder_days_before ?? 7),
      reminder_template: settings.reminder_template ?? DEFAULT_REMINDER_TEMPLATE,
      welcome_template: settings.welcome_template ?? DEFAULT_WELCOME_TEMPLATE,
    });
  }, [settings]);

  async function save(): Promise<void> {
    setSaving(true);
    let logo_url = settings?.logo_url ?? null;
    try {
      if (file) logo_url = await uploadImage(file, "logos");
      const { error } = await supabase.from("garage_settings").upsert({
        id: true,
        name: form.name,
        phone: form.phone,
        whatsapp: form.whatsapp,
        address: form.address,
        maps_url: form.maps_url,
        default_interval_km: Number(form.default_interval_km) || 5000,
        default_interval_months: Number(form.default_interval_months) || 6,
        oil_brands: form.oil_brands,
        filter_brands: form.filter_brands,
        reminder_days_before: Number(form.reminder_days_before) || 7,
        reminder_template: form.reminder_template || DEFAULT_REMINDER_TEMPLATE,
        welcome_template: form.welcome_template || DEFAULT_WELCOME_TEMPLATE,
        logo_url,
      });
      if (error) throw error;
      void qc.invalidateQueries();
      setFile(null);
      toast.success(t("save"));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-bold">{t("settings")}</h1>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="surface-lux space-y-4 rounded-2xl p-6 lg:col-span-2">
          <h2 className="font-display text-lg font-semibold">{t("garageName")}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label>{t("garageName")}</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label>{t("phone")}</Label>
              <Input dir="ltr" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label>{t("whatsapp")}</Label>
              <Input dir="ltr" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label>{t("address")}</Label>
              <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </div>
            <div className="grid gap-2 sm:col-span-2">
              <Label>{t("mapsLink")}</Label>
              <Input dir="ltr" value={form.maps_url} onChange={(e) => setForm({ ...form, maps_url: e.target.value })} />
            </div>
          </div>

          <h2 className="font-display pt-2 text-lg font-semibold">{t("intervals")}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label>{t("intervalKm")}</Label>
              <Input
                type="number"
                dir="ltr"
                value={form.default_interval_km}
                onChange={(e) => setForm({ ...form, default_interval_km: e.target.value })}
              />
            </div>
            <div className="grid gap-2">
              <Label>{t("intervalMonths")}</Label>
              <Input
                type="number"
                dir="ltr"
                value={form.default_interval_months}
                onChange={(e) => setForm({ ...form, default_interval_months: e.target.value })}
              />
            </div>
          </div>

          <h2 className="font-display pt-2 text-lg font-semibold">{t("reminderSettings")}</h2>
          <div className="grid gap-4">
            <div className="grid gap-2 sm:max-w-48">
              <Label>{t("reminderDaysBefore")}</Label>
              <Input
                type="number"
                dir="ltr"
                value={form.reminder_days_before}
                onChange={(e) => setForm({ ...form, reminder_days_before: e.target.value })}
              />
            </div>
            <div className="grid gap-2">
              <Label>{t("reminderTemplate")}</Label>
              <Textarea
                rows={5}
                value={form.reminder_template}
                onChange={(e) => setForm({ ...form, reminder_template: e.target.value })}
              />
              <p className="text-xs text-muted-foreground">{t("templateVars")}</p>
            </div>
            <div className="grid gap-2">
              <Label>{t("welcomeTemplate")}</Label>
              <Textarea
                rows={7}
                value={form.welcome_template}
                onChange={(e) => setForm({ ...form, welcome_template: e.target.value })}
              />
              <p className="text-xs text-muted-foreground">{t("welcomeVars")}</p>
            </div>
          </div>

          <TagEditor
            label={t("oilBrands")}
            values={form.oil_brands}
            onChange={(oil_brands) => setForm({ ...form, oil_brands })}
          />
          <TagEditor
            label={t("filterBrands")}
            values={form.filter_brands}
            onChange={(filter_brands) => setForm({ ...form, filter_brands })}
          />

          <Button className=" w-full" onClick={save} disabled={saving}>
            {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
            {t("save")}
          </Button>
        </div>

        <div className="space-y-6">
          <div className="surface-lux rounded-2xl p-6 text-center">
            <Label className="mb-3 block">{t("logo")}</Label>
            <div className="mx-auto mb-4 flex size-28 items-center justify-center overflow-hidden rounded-2xl border border-border bg-secondary">
              {file ? (
                <img src={URL.createObjectURL(file)} alt="logo" className="size-full object-cover" />
              ) : (
                <StorageImage
                  path={settings?.logo_url}
                  alt="logo"
                  className="size-full object-cover"
                  fallback={<Upload className="size-8 text-muted-foreground" />}
                />
              )}
            </div>
            <Input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </div>

          <div className="surface-lux space-y-4 rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <Label>{t("darkMode")}</Label>
              <Switch checked={dark} onCheckedChange={(v) => toggle(v)} />
            </div>
            <div className="flex items-center justify-between">
              <Label>{t("language")}</Label>
              <Button variant="outline" size="sm" onClick={() => setLang(lang === "ar" ? "en" : "ar")}>
                {lang === "ar" ? "English" : "العربية"}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function TagEditor({
  label,
  values,
  onChange,
}: {
  label: string;
  values: string[];
  onChange: (v: string[]) => void;
}) {
  const [draft, setDraft] = useState("");
  return (
    <div className="grid gap-2">
      <Label>{label}</Label>
      <div className="flex flex-wrap gap-2">
        {values.map((v) => (
          <span key={v} className="flex items-center gap-1 rounded-lg border border-border bg-secondary px-2.5 py-1 text-sm">
            {v}
            <button onClick={() => onChange(values.filter((x) => x !== v))} className="text-muted-foreground hover:text-primary">
              <X className="size-3.5" />
            </button>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && draft.trim()) {
              e.preventDefault();
              onChange([...new Set([...values, draft.trim()])]);
              setDraft("");
            }
          }}
        />
        <Button
          variant="outline"
          onClick={() => {
            if (!draft.trim()) return;
            onChange([...new Set([...values, draft.trim()])]);
            setDraft("");
          }}
        >
          +
        </Button>
      </div>
    </div>
  );
}
