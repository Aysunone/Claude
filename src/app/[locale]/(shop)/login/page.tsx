import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { loginAction } from "@/actions/account";
import { AuthFrame } from "@/components/auth-frame";
import { Field, Form } from "@/components/ui";
import { Link, redirect } from "@/i18n/routing";
import { pageMeta } from "@/lib/seo";
import { currentUser } from "@/server/auth";
export async function generateMetadata(): Promise<Metadata> { const [l, t] = await Promise.all([getLocale(), getTranslations("auth")]); return { ...pageMeta(l, "/login", { title: t("login"), noindex: true }), referrer: "no-referrer" }; }
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; token?: string }> }) {
  const [t, c, a, l, user, sp] = await Promise.all([getTranslations("auth"), getTranslations("checkout"), getTranslations("account"), getLocale(), currentUser(), searchParams]);
  if (user) redirect({ href: "/account", locale: l });
  const next = sp.next ? `?next=${encodeURIComponent(sp.next)}` : "";
  void c; void a; void next;
  return <AuthFrame title={t("login")} lead={undefined}><><Form action={loginAction} submit={t("loginCta")}><input type="hidden" name="next" value={sp.next ?? ""} /><Field name="email" type="email" autoComplete="email" label={c("email")} /><Field name="password" type="password" autoComplete="current-password" label={a("password")} /></Form><p className="mt-5"><Link href="/forgot" className="link">{t("forgot")}</Link></p><p className="mt-9 border-t border-line pt-6 text-muted">{t("noAccount")} <Link href={`/register${next}`} className="link text-ink">{t("register")}</Link></p></></AuthFrame>;
}
