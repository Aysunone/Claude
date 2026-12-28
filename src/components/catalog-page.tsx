import { asc, eq } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import { unstable_cache } from "next/cache";
import { db, schema } from "@/db/client";
import { Link } from "@/i18n/routing";
import { filtersFromParams, hasOffers, listProducts, type Filters, type Sort } from "@/server/catalog";
import { CatalogShell } from "./filters";
import { gridCls, ProductGrid } from "./product-card";
import { Empty } from "./server-ui";
export type SP = Promise<Record<string, string | string[] | undefined>>;
const brandList = unstable_cache(() => db.select({ slug: schema.brands.slug, name: schema.brands.name }).from(schema.brands).where(eq(schema.brands.active, true)).orderBy(asc(schema.brands.name)), ["brand-list"], { tags: ["catalog"], revalidate: 300 });
export function CatalogSection(p: { path: string; sp: SP; preset?: Partial<Filters>; hide?: string[]; sort?: Sort }) { return <Section {...p} />; }
const TABS = [["allPerfumes", "/perfumes"], ["women", "/women"], ["men", "/men"], ["unisex", "/unisex"], ["best", "/best-sellers"], ["offers", "/offers"]] as const;
export async function CatalogTabs({ on }: { on: (typeof TABS)[number][0] }) {
  const [t, offers] = await Promise.all([getTranslations("nav"), hasOffers()]);
  return <nav aria-label={t("perfumes")} className="mt-6 flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted">{TABS.filter(([k]) => k !== "offers" || offers).map(([k, href]) => <Link eager key={k} href={href} aria-current={k === on ? "page" : undefined} className="py-2 underline-offset-8 hover:text-ink aria-[current]:text-ink aria-[current]:underline">{t(k)}</Link>)}</nav>;
}
async function Section({ path, sp, preset = {}, hide, sort: first }: { path: string; sp: SP; preset?: Partial<Filters>; hide?: string[]; sort?: Sort }) {
  const raw = await sp, f = filtersFromParams(raw), [t, brands, r] = await Promise.all([getTranslations("catalog"), brandList(), listProducts({ ...f.filters, ...preset }, { sort: raw.sort ? f.sort : (first ?? f.sort), page: f.page })]);
  const href = (page: number) => { const q = new URLSearchParams(Object.entries(raw).flatMap(([k, v]) => (typeof v === "string" ? [[k, v]] : []))); if (page > 1) q.set("page", String(page)); else q.delete("page"); return `${path}${q.size ? `?${q}` : ""}`; };
  return (
    <div className="pb-24"><CatalogShell brands={brands} total={r.total} hide={hide}>
      {r.items.length ? <ProductGrid items={r.items} eager={3} className="md:grid-cols-3" /> : <Empty title={t("empty")} body={t("emptyBody")}><Link href={path} className="btn-line">{t("clear")}</Link><AskLink /></Empty>}
      {r.pages > 1 && <nav aria-label={t("page", { page: r.page, pages: r.pages })} className="mt-16 flex items-center justify-center gap-6">{r.page > 1 ? <Link rel="prev" href={href(r.page - 1)} className="btn-line">{t("prev")}</Link> : null}<span className="tabular-nums text-muted">{t("page", { page: r.page, pages: r.pages })}</span>{r.page < r.pages ? <Link rel="next" href={href(r.page + 1)} className="btn-line">{t("next")}</Link> : null}</nav>}
    </CatalogShell></div>
  );
}
async function AskLink() { const t = await getTranslations("home"); return <Link href="/assistant" className="btn">{t("heroAi")}</Link>; }
