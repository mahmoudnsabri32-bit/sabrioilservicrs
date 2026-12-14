import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { MessageCircle, Phone, Plus, Search, UserPlus } from "lucide-react";
import { useCustomers, useVehicles } from "@/lib/data";
import { useI18n } from "@/lib/i18n";
import { CustomerDialog, DeleteButton, WelcomeButton } from "@/components/CustomerDialog";
import { VehicleDialog } from "@/components/VehicleDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/customers")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "العملاء | Sabri Oil Services" },
      { name: "description", content: "إدارة بيانات عملاء المركز: الأسماء، الجوال، واتساب والملاحظات." },
      { property: "og:title", content: "العملاء | Sabri Oil Services" },
      { property: "og:description", content: "قاعدة بيانات كاملة لعملاء مركز Sabri Oil Services." },
    ],
  }),
  component: CustomersPage,
});

function CustomersPage() {
  const { t } = useI18n();
  const { data: customers } = useCustomers();
  const { data: vehicles } = useVehicles();
  const [q, setQ] = useState("");

  const list = (customers ?? []).filter((c) =>
    q.trim() ? `${c.full_name} ${c.mobile} ${c.whatsapp}`.toLowerCase().includes(q.trim().toLowerCase()) : true,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">{t("customers")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {list.length} {t("results")}
          </p>
        </div>
        <CustomerDialog
          trigger={
            <Button className="">
              <UserPlus className="size-4" />
              {t("addCustomer")}
            </Button>
          }
        />
      </div>

      <div className="relative">
        <Search className="absolute top-1/2 size-4 -translate-y-1/2 text-muted-foreground ltr:left-3 rtl:right-3" />
        <Input
          className="ltr:pl-9 rtl:pr-9"
          placeholder={t("searchPlaceholder")}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {list.map((c, i) => {
          const cars = (vehicles ?? []).filter((v) => v.customer_id === c.id);
          return (
            <div key={c.id} className="surface-lux rounded-2xl p-5" style={{ animationDelay: `${i * 40}ms` }}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-display truncate text-lg font-semibold">{c.full_name}</p>
                  <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground" dir="ltr">
                    <Phone className="size-3.5" /> {c.mobile || "—"}
                  </p>
                </div>
                {c.whatsapp ? (
                  <a
                    href={`https://wa.me/${c.whatsapp.replace(/[^0-9]/g, "")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg border border-success/40 bg-success/10 p-2 text-success transition-colors hover:bg-success/20"
                  >
                    <MessageCircle className="size-4" />
                  </a>
                ) : null}
              </div>

              {c.notes ? <p className="mt-3 line-clamp-2 text-xs text-muted-foreground">{c.notes}</p> : null}

              <div className="mt-4 flex flex-wrap gap-2">
                {cars.map((v) => (
                  <Link
                    key={v.id}
                    to="/vehicles/$vehicleId"
                    params={{ vehicleId: v.id }}
                    className="rounded-lg border border-border bg-secondary px-2.5 py-1 text-xs font-medium transition-colors hover:border-primary/50"
                  >
                    {v.plate} · {v.brand}
                  </Link>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                <div className="flex gap-1">
                  <CustomerDialog
                    customer={c}
                    trigger={
                      <Button variant="ghost" size="sm">
                        {t("edit")}
                      </Button>
                    }
                  />
                  <WelcomeButton customer={c} vehicle={cars[0]} />
                  <DeleteButton table="customers" id={c.id} label={t("delete")} />
                </div>
                <VehicleDialog
                  customerId={c.id}
                  trigger={
                    <Button variant="outline" size="sm">
                      <Plus className="size-3.5" />
                      {t("addVehicle")}
                    </Button>
                  }
                />
              </div>
            </div>
          );
        })}
      </div>

      {list.length === 0 ? <p className="py-16 text-center text-muted-foreground">{t("noData")}</p> : null}
    </div>
  );
}
