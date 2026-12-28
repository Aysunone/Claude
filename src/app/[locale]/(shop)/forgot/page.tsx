import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { forgotAction } from "@/actions/account";
import { AuthFrame } from "@/components/auth-frame";
import { Field, Form } from "@/components/ui";
import { Link, redirect } from "@/i18n/routing";
import { pageMeta } from "@/lib/seo";
import { currentUser } from "@/server/auth";
export async function generateMetadata(): Promise<Metadata> { const [l, t] = await Promise.all([getLocale(), getTranslations("auth")]); return { ...pageMeta(l, "/forgot", { title: t("forgotTitle"), noindex: true }), referrer: "no-referrer" }; }
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; token?: string }> }) {
  const [t, c, a, l, user, sp] = await Promise.all([getTranslations("auth"), getTranslations("checkout"), getTranslations("account"), getLocale(), currentUser(), searchParams]);
  if (user) redirect({ href: "/account", locale: l });
  const next = sp.next ? `?next=${encodeURIComponent(sp.next)}` : "";
  void c; void a; void next;
  return <AuthFrame title={t("forgotTitle")} lead={t("forgotBody")}><><Form action={forgotAction} submit={t("forgotCta")} done={t("forgotDone")}><Field name="email" type="email" autoComplete="email" label={c("email")} /></Form><p className="mt-6"><Link href="/login" className="link">{t("loginCta")}</Link></p></></AuthFrame>;
}
