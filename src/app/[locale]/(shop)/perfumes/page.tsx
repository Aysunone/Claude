import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { CatalogSection, CatalogTabs, type SP } from "@/components/catalog-page";
import { Crumbs, PageHead } from "@/components/server-ui";
import { FAMILIES, type Family } from "@/lib/constants";
import { pageMeta } from "@/lib/seo";
type P = { searchParams: SP };
const one = (v: unknown): v is Family => FAMILIES.includes(v as Family);
export async function generateMetadata({ searchParams }: P): Promise<Metadata> {
  const [sp, l, t, f] = await Promise.all([searchParams, getLocale(), getTranslations("catalog"), getTranslations("family")]);
  // Filter combinations are for people; only the main list and family pages are for search engines.
  return pageMeta(l, "/perfumes", { title: one(sp.family) ? `${t("title")}: ${f(sp.family)}` : t("title"), noindex: Object.keys(sp).length > 0 });
}
export default async function Page({ searchParams }: P) {
  const [sp, t, f, fl] = await Promise.all([searchParams, getTranslations("catalog"), getTranslations("family"), getTranslations("familyLine")]);
  return <div className="wrap"><PageHead title={sp.q ? t("resultsFor", { q: String(sp.q).slice(0, 80) }) : one(sp.family) ? f(sp.family) : t("title")} lead={one(sp.family) ? fl(sp.family) : t("lead")} eyebrow={t("eyebrow")}><Crumbs items={[{ name: t("title"), href: "/perfumes" }]} /><CatalogTabs on="allPerfumes" /></PageHead><CatalogSection path="/perfumes" sp={searchParams} /></div>;
}
