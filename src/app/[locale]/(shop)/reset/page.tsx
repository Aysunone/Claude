import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { resetAction } from "@/actions/account";
import { AuthFrame } from "@/components/auth-frame";
import { Field, Form } from "@/components/ui";
import { Link, redirect } from "@/i18n/routing";
import { pageMeta } from "@/lib/seo";
import { currentUser } from "@/server/auth";
export async function generateMetadata(): Promise<Metadata> { const [l, t] = await Promise.all([getLocale(), getTranslations("auth")]); return { ...pageMeta(l, "/reset", { title: t("resetTitle"), noindex: true }), referrer: "no-referrer" }; }
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; token?: string }> }) {
  const [t, c, a, l, user, sp] = await Promise.all([getTranslations("auth"), getTranslations("checkout"), getTranslations("account"), getLocale(), currentUser(), searchParams]);
  if (user) redirect({ href: "/account", locale: l });
  const next = sp.next ? `?next=${encodeURIComponent(sp.next)}` : "";
  void c; void a; void next;
  return <AuthFrame title={t("resetTitle")} lead={undefined}><><Form action={resetAction} submit={t("resetCta")} done={t("resetDone")}><input type="hidden" name="token" value={sp.token ?? ""} /><Field name="password" type="password" autoComplete="new-password" label={a("newPassword")} hint={a("passwordHint")} /></Form><p className="mt-6"><Link href="/login" className="link">{t("loginCta")}</Link></p></></AuthFrame>;
}
