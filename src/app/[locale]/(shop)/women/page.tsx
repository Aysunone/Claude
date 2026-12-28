import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { CatalogSection, type SP } from "@/components/catalog-page";
import { Crumbs, PageHead } from "@/components/server-ui";
import { pageMeta } from "@/lib/seo";
export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> { const [l, t, sp] = await Promise.all([getLocale(), getTranslations("nav"), searchParams]); return pageMeta(l, "/women", { title: t("women"), noindex: Object.keys(sp).length > 0 }); }
export default async function Page({ searchParams }: { searchParams: SP }) {
  const [n, t] = await Promise.all([getTranslations("nav"), getTranslations("catalog")]);
  return <div className="wrap"><PageHead title={n("women")} lead={undefined}><Crumbs items={[{ name: t("title"), href: "/perfumes" }, { name: n("women"), href: "/women" }]} /></PageHead><CatalogSection path="/women" sp={searchParams} preset={{ gender: ["women"] }} hide={["gender"]} sort="popular" /></div>;
}
