import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { registerAction } from "@/actions/account";
import { AuthFrame } from "@/components/auth-frame";
import { Field, Form } from "@/components/ui";
import { Link, redirect } from "@/i18n/routing";
import { pageMeta } from "@/lib/seo";
import { currentUser } from "@/server/auth";
export async function generateMetadata(): Promise<Metadata> { const [l, t] = await Promise.all([getLocale(), getTranslations("auth")]); return { ...pageMeta(l, "/register", { title: t("register"), noindex: true }), referrer: "no-referrer" }; }
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; token?: string }> }) {
  const [t, c, a, l, user, sp] = await Promise.all([getTranslations("auth"), getTranslations("checkout"), getTranslations("account"), getLocale(), currentUser(), searchParams]);
  if (user) redirect({ href: "/account", locale: l });
  const next = sp.next ? `?next=${encodeURIComponent(sp.next)}` : "";
  void c; void a; void next;
  return <AuthFrame title={t("register")} lead={t("perk")}><><Form action={registerAction} submit={t("registerCta")}><input type="hidden" name="next" value={sp.next ?? ""} /><div className="grid gap-5 sm:grid-cols-2"><Field name="firstName" autoComplete="given-name" label={c("firstName")} /><Field name="lastName" autoComplete="family-name" label={c("lastName")} optional={c("optional")} /></div><Field name="email" type="email" autoComplete="email" label={c("email")} /><Field name="password" type="password" autoComplete="new-password" label={a("password")} hint={a("passwordHint")} /></Form><p className="mt-9 border-t border-line pt-6 text-muted">{t("haveAccount")} <Link href={`/login${next}`} className="link text-ink">{t("loginCta")}</Link></p></></AuthFrame>;
}
