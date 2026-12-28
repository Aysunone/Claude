import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Chevron } from "@/components/icons";
import { Crumbs, JsonLd, PageHead } from "@/components/server-ui";
import { faq } from "@/i18n/pages";
import { pageMeta } from "@/lib/seo";
export async function generateMetadata(): Promise<Metadata> { const [l, t] = await Promise.all([getLocale(), getTranslations("info")]); return pageMeta(l, "/faq", { title: t("faq") }); }
export default async function Page() {
  const [l, t] = await Promise.all([getLocale(), getTranslations("info")]), rows = faq[l];
  return <div className="wrap pb-24"><PageHead title={t("faq")}><Crumbs items={[{ name: t("faq"), href: "/faq" }]} /></PageHead><JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: rows.map((r) => ({ "@type": "Question", name: r.h, acceptedAnswer: { "@type": "Answer", text: r.p } })) }} /><div className="max-w-4xl border-t border-line">{rows.map((r) => <details key={r.h} className="group border-b border-line"><summary className="flex list-none items-center justify-between gap-6 py-6 font-display text-2xl [&::-webkit-details-marker]:hidden">{r.h}<Chevron className="shrink-0 transition-transform group-open:rotate-180" /></summary><p className="max-w-[66ch] pb-7 text-lg text-muted">{r.p}</p></details>)}</div></div>;
}
