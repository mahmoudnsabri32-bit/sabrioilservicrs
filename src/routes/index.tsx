import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Loader2, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "صبري لخدمة الزيوت — نظام إدارة المركز" },
      {
        name: "description",
        content: "دخول فريق مركز صبري لخدمة الزيوت لإدارة العملاء والمركبات وسجلات تغيير الزيت والتذكيرات.",
      },
      { property: "og:title", content: "صبري لخدمة الزيوت — نظام إدارة المركز" },
      { property: "og:description", content: "إدارة احترافية لخدمات تغيير الزيت والصيانة الدورية." },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { t, lang, setLang } = useI18n();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [accountExists, setAccountExists] = useState<boolean | null>(null);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/dashboard", replace: true });
    });
    void supabase.rpc("account_exists").then(({ data }) => setAccountExists(Boolean(data)));
  }, [navigate]);

  async function signIn(): Promise<void> {
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    void navigate({ to: "/dashboard", replace: true });
  }

  async function signUp(): Promise<void> {
    setLoading(true);
    const { data: exists } = await supabase.rpc("account_exists");
    if (exists) {
      setAccountExists(true);
      setLoading(false);
      toast.error("هذا النظام مخصص لمستخدم واحد فقط، الحساب موجود مسبقًا.");
      return;
    }
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { full_name: fullName }, emailRedirectTo: window.location.origin },
    });
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    if (data.session) {
      void navigate({ to: "/dashboard", replace: true });
      return;
    }
    toast.success("تم إنشاء الحساب، تحقق من بريدك الإلكتروني للتفعيل.");
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 py-10">
      <div className="carbon-panel absolute inset-0 opacity-95" />
      <div className="red-gradient absolute -top-40 size-[420px] rounded-full opacity-25 blur-3xl ltr:-left-32 rtl:-right-32" />

      <div className="stat-rise relative z-10 w-full max-w-md">
        <div className="mb-10 text-center">
          <div className="relative mx-auto mb-6 flex size-48 items-center justify-center">
            <span className="absolute inset-0 rounded-full bg-gradient-to-tr from-primary/20 via-white/5 to-primary/10 blur-2xl" aria-hidden />
            <span className="absolute -inset-3 rounded-full border border-white/10 bg-gradient-to-b from-white/10 to-white/[0.02] shadow-2xl backdrop-blur-md" aria-hidden />
            <span className="absolute -inset-1 rounded-full border border-primary/40" aria-hidden />
            <span className="absolute inset-0 rounded-full border border-white/20" aria-hidden />
            <BrandLogo className="relative z-10 size-36 rounded-full object-cover" />
          </div>
          <h1 className="font-display text-5xl font-bold tracking-tight text-white">{t("appName")}</h1>
          <p className="mt-3 text-sm font-medium text-white/60">{t("tagline")}</p>
        </div>


        <div className="surface-lux rounded-2xl p-6">
          <Tabs defaultValue="login">
            {accountExists === false ? (
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="login">{t("login")}</TabsTrigger>
                <TabsTrigger value="signup">{t("signup")}</TabsTrigger>
              </TabsList>
            ) : null}

            <TabsContent value="login" className="mt-5 space-y-4">
              <div className="grid gap-2">
                <Label>{t("email")}</Label>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} dir="ltr" />
              </div>
              <div className="grid gap-2">
                <Label>{t("password")}</Label>
                <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} dir="ltr" />
              </div>
              <Button className="w-full glow-red" onClick={signIn} disabled={loading}>
                {loading ? <Loader2 className="size-4 animate-spin" /> : <ShieldCheck className="size-4" />}
                {t("login")}
              </Button>
              {accountExists ? (
                <p className="text-center text-xs text-muted-foreground">نظام بمستخدم واحد — لا يمكن إنشاء حسابات جديدة</p>
              ) : null}
            </TabsContent>

            {accountExists === false ? (
              <TabsContent value="signup" className="mt-5 space-y-4">
                <div className="grid gap-2">
                  <Label>{t("fullName")}</Label>
                  <Input value={fullName} onChange={(e) => setFullName(e.target.value)} />
                </div>
                <div className="grid gap-2">
                  <Label>{t("email")}</Label>
                  <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} dir="ltr" />
                </div>
                <div className="grid gap-2">
                  <Label>{t("password")}</Label>
                  <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} dir="ltr" />
                </div>
                <Button className="w-full glow-red" onClick={signUp} disabled={loading}>
                  {loading ? <Loader2 className="size-4 animate-spin" /> : null}
                  {t("signup")}
                </Button>
              </TabsContent>
            ) : null}
          </Tabs>
        </div>


        <button
          className="mx-auto mt-6 block text-xs text-white/40 transition-colors hover:text-white"
          onClick={() => setLang(lang === "ar" ? "en" : "ar")}
        >
          {lang === "ar" ? "English" : "العربية"}
        </button>
      </div>
    </div>
  );
}
