import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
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
  Languages,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n, type TKey } from "@/lib/i18n";
import { useSettings } from "@/lib/data";
import { StorageImage } from "@/components/StorageImage";
import { BrandLogo } from "@/components/BrandLogo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const nav: { to: string; key: TKey; icon: typeof Car }[] = [
  { to: "/dashboard", key: "dashboard", icon: LayoutDashboard },
  { to: "/customers", key: "customers", icon: Users },
  { to: "/vehicles", key: "vehicles", icon: Car },
  { to: "/services", key: "services", icon: Droplets },
  { to: "/reminders", key: "reminders", icon: BellRing },
  { to: "/reports", key: "reports", icon: FileBarChart },
  { to: "/settings", key: "settings", icon: SettingsIcon },
];

export function useTheme() {
  const [dark, setDark] = useState(true);
  useEffect(() => {
    const stored = window.localStorage.getItem("sabri-theme");
    const isDark = stored ? stored === "dark" : true;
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
          "carbon-panel fixed inset-y-0 z-50 flex w-72 flex-col border-border/40 transition-transform duration-300 ltr:left-0 ltr:border-r rtl:right-0 rtl:border-l lg:translate-x-0",
          open ? "translate-x-0" : "ltr:-translate-x-full rtl:translate-x-full",
        )}
      >
        <div className="flex items-center gap-3 border-b border-white/10 px-6 py-6">
          {settings?.logo_url ? (
            <div className="red-gradient glow-red flex size-11 items-center justify-center rounded-xl">
              <StorageImage
                path={settings.logo_url}
                alt="logo"
                className="size-11 rounded-xl object-cover"
                fallback={<BrandLogo className="size-11" glow={false} />}
              />
            </div>
          ) : (
            <BrandLogo className="size-11" glow={false} />
          )}
          <div className="leading-tight">
            <p className="font-display text-lg font-bold">{settings?.name || t("appName")}</p>
            <p className="text-xs text-white/50">{t("tagline")}</p>
          </div>
        </div>


        <nav className="flex-1 space-y-1 px-3 py-5">
          {nav.map(({ to, key, icon: Icon }) => {
            const active = pathname.startsWith(to);
            return (
              <Link
                key={to}
                to={to}
                className={cn(
                  "group flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-200",
                  active
                    ? "red-gradient glow-red text-primary-foreground"
                    : "text-white/65 hover:bg-white/5 hover:text-white",
                )}
              >
                <Icon className={cn("size-5 transition-transform group-hover:scale-110")} />
                {t(key)}
              </Link>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-white/10 p-4">
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="sm"
              className="flex-1 text-white/70 hover:bg-white/10 hover:text-white"
              onClick={() => toggle()}
            >
              {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="flex-1 text-white/70 hover:bg-white/10 hover:text-white"
              onClick={() => setLang(lang === "ar" ? "en" : "ar")}
            >
              <Languages className="size-4" />
              {lang === "ar" ? "EN" : "ع"}
            </Button>
          </div>
          <Button variant="ghost" className="w-full justify-start text-white/70 hover:bg-white/10 hover:text-white" onClick={signOut}>
            <LogOut className="size-4" />
            {t("logout")}
          </Button>
        </div>
      </aside>

      {open ? (
        <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden" onClick={() => setOpen(false)} />
      ) : null}

      <div className="ltr:lg:pl-72 rtl:lg:pr-72">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-border bg-background/80 px-4 py-3 backdrop-blur-xl lg:px-8">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setOpen(true)}>
            <Menu className="size-5" />
          </Button>
          <BrandLogo className="size-8 lg:hidden" glow={false} />
          <Gauge className="hidden size-5 text-primary lg:block" />
          <span className="font-display text-sm font-semibold tracking-wide text-muted-foreground">
            {settings?.name || t("appName")}
          </span>
        </header>
        <main className="p-4 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
