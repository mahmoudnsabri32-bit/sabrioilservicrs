import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Boxes,
  Car,
  Droplets,
  Gauge,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Settings as SettingsIcon,
  Sun,
  Users,
  FileBarChart,
  BellRing,
  Stethoscope,
  Languages,
} from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n, type TKey } from "@/lib/i18n";
import { useServices, useSettings, useVehicles } from "@/lib/data";
import { buildCustomerRates, computeNext } from "@/lib/service-status";
import { isDue } from "@/lib/reminders";
import { StorageImage } from "@/components/StorageImage";
import { BrandLogo } from "@/components/BrandLogo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const nav: { to: string; key: TKey; icon: typeof Car }[] = [
  { to: "/dashboard", key: "dashboard", icon: LayoutDashboard },
  { to: "/customers", key: "customers", icon: Users },
  { to: "/vehicles", key: "vehicles", icon: Car },
  { to: "/services", key: "services", icon: Droplets },
  { to: "/inventory", key: "inventory", icon: Boxes },
  { to: "/reminders", key: "reminders", icon: BellRing },
  { to: "/checkups", key: "checkups", icon: Stethoscope },
  { to: "/reports", key: "reports", icon: FileBarChart },
  { to: "/settings", key: "settings", icon: SettingsIcon },
];

export function useTheme() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const stored = window.localStorage.getItem("sabri-theme");
    const isDark = stored === "dark";
    setDark(isDark);
    document.documentElement.classList.toggle("dark", isDark);
  }, []);
  const toggle = (next?: boolean) => {
    const value = next ?? !dark;
    setDark(value);
    document.documentElement.classList.toggle("dark", value);
    window.localStorage.setItem("sabri-theme", value ? "dark" : "light");
  };
  return { dark, toggle };
}

export function AppShell({ children }: { children: ReactNode }) {
  const { t, lang, setLang } = useI18n();
  const { dark, toggle } = useTheme();
  const { data: settings } = useSettings();
  const { data: vehicles } = useVehicles();
  const { data: services } = useServices();
  const dueCount = useMemo(() => {
    const daysBefore = settings?.reminder_days_before ?? 7;
    const rates = buildCustomerRates(vehicles ?? [], services ?? []);
    return (vehicles ?? []).filter((v) => {
      const history = (services ?? []).filter((s) => s.vehicle_id === v.id);
      return isDue(computeNext(v, history[0] ?? null, history, rates.get(v.customer_id) ?? null), daysBefore);
    }).length;
  }, [vehicles, services, settings]);
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  async function signOut() {
    await supabase.auth.signOut();
    void navigate({ to: "/", replace: true });
  }

  return (
    <div className="min-h-screen bg-background">
      <aside
        className={cn(
          "bg-sidebar text-sidebar-foreground fixed inset-y-0 z-50 flex w-72 flex-col border-border/40 transition-transform duration-300 ltr:left-0 ltr:border-r rtl:right-0 rtl:border-l lg:translate-x-0",
          open ? "translate-x-0" : "max-lg:ltr:-translate-x-full max-lg:rtl:translate-x-full",
        )}
      >
        <div className="flex items-center gap-3 border-b border-sidebar-border px-6 py-6">
          {settings?.logo_url ? (
            <div className="bg-logo-badge flex size-14 items-center justify-center rounded-xl">
              <StorageImage
                path={settings.logo_url}
                alt="logo"
                className="size-14 rounded-full object-contain"
                fallback={<BrandLogo className="size-14" glow={false} />}
              />
            </div>
          ) : (
            <BrandLogo className="size-14" glow={false} />
          )}
          <div className="leading-tight">
            <p className="font-display break-words text-base font-bold">{settings?.name || t("appName")}</p>
            <p className="text-xs text-muted-foreground">{t("tagline")}</p>
          </div>
        </div>


        <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-5">
          {nav.map(({ to, key, icon: Icon }) => {
            const active = pathname.startsWith(to);
            return (
              <Link
                key={to}
                to={to}
                className={cn(
                  "group flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-200",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-foreground",
                )}
              >
                <Icon className={cn("size-5 transition-colors")} />
                {t(key)}
                {key === "reminders" && dueCount > 0 && (
                  <span
                    className={cn(
                      "ms-auto rounded-full px-2 py-0.5 text-xs font-bold",
                      active ? "bg-primary-foreground/20 text-primary-foreground" : "bg-primary text-primary-foreground",
                    )}
                  >
                    {dueCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-sidebar-border p-4">
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="sm"
              aria-label={t("darkMode")}
              className="flex-1 text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-foreground"
              onClick={() => toggle()}
            >
              {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="flex-1 text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-foreground"
              onClick={() => setLang(lang === "ar" ? "en" : "ar")}
            >
              <Languages className="size-4" />
              {lang === "ar" ? "EN" : "ع"}
            </Button>
          </div>
          <Button variant="ghost" className="w-full justify-start text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-foreground" onClick={signOut}>
            <LogOut className="size-4" />
            {t("logout")}
          </Button>
        </div>
      </aside>

      {open ? (
        <div className="fixed inset-0 z-40 bg-overlay/60 lg:hidden" onClick={() => setOpen(false)} />
      ) : null}

      <div className="ltr:lg:pl-72 rtl:lg:pr-72">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-border bg-background px-4 py-3 lg:px-8">
          <Button variant="ghost" size="icon" className="lg:hidden" aria-label={t("quickAccess")} onClick={() => setOpen(true)}>
            <Menu className="size-5" />
          </Button>
          <BrandLogo className="size-8 lg:hidden" glow={false} />
          <Gauge className="hidden size-5 text-primary lg:block" />
          <div className="min-w-0 leading-tight">
            <p className="font-display truncate text-sm font-semibold tracking-wide">
              {t(nav.find((n) => pathname.startsWith(n.to))?.key ?? "dashboard")}
            </p>
            <p className="truncate text-[11px] text-muted-foreground">{settings?.name || t("appName")}</p>
          </div>
          {dueCount > 0 ? (
            <Link
              to="/reminders"
              className="ms-auto flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/20"
            >
              <BellRing className="size-3.5" />
              {dueCount}
            </Link>
          ) : null}
        </header>
        <main className="mx-auto w-full max-w-[1600px] p-4 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
