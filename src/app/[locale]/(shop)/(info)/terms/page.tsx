import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Crumbs, PageHead } from "@/components/server-ui";
import { legal } from "@/i18n/pages";
import { pageMeta } from "@/lib/seo";
export async function generateMetadata(): Promise<Metadata> { const [l, t] = await Promise.all([getLocale(), getTranslations("info")]); return pageMeta(l, "/terms", { title: t("terms") }); }
export default async function Page() {
  const [l, t] = await Promise.all([getLocale(), getTranslations("info")]);
  return <article className="wrap pb-24"><PageHead title={t("terms")}><Crumbs items={[{ name: t("terms"), href: "/terms" }]} /></PageHead><div className="max-w-[68ch] space-y-10"><p className="border border-gold/50 p-4 text-muted">{t("draft")}</p>{legal.terms[l].map((s) => <section key={s.h}><h2 className="mb-3 text-3xl">{s.h}</h2><p className="text-lg">{s.p}</p></section>)}</div></article>;
}
