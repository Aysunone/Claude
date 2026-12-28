import { and, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { unstable_cache } from "next/cache";
import { notFound } from "next/navigation";
import { cache } from "react";
import { CatalogSection, type SP } from "@/components/catalog-page";
import { Crumbs, PageHead } from "@/components/server-ui";
import { db, schema } from "@/db/client";
import { pageMeta } from "@/lib/seo";
type P = { params: Promise<{ slug: string }>; searchParams: SP };
const load = cache(unstable_cache(async (slug: string) => (await db.select().from(schema.brands).where(and(eq(schema.brands.slug, slug), eq(schema.brands.active, true))))[0] ?? null, ["brands-by-slug"], { tags: ["catalog"], revalidate: 300 }));
export async function generateMetadata({ params, searchParams }: P): Promise<Metadata> { const [{ slug }, l, sp] = await Promise.all([params, getLocale(), searchParams]), b = await load(slug); return b ? pageMeta(l, `/brands/${slug}`, { title: b.name, description: b.description[l], image: b.imageUrl, noindex: Object.keys(sp).length > 0 }) : {}; }
export default async function Page({ params, searchParams }: P) {
  const { slug } = await params, [b, l, t] = await Promise.all([load(slug), getLocale(), getTranslations("catalog")]);
  if (!b) notFound();
  return <div className="wrap"><PageHead title={b.name} lead={b.description[l]}><Crumbs items={[{ name: t("brandsTitle"), href: "/brands" }, { name: b.name, href: `/brands/${slug}` }]} /></PageHead>{b.imageUrl && <div className="relative mb-10 aspect-[21/8] overflow-hidden"><Image src={b.imageUrl} alt={b.name} fill sizes="100vw" className="object-cover" /></div>}<CatalogSection path={`/brands/${slug}`} sp={searchParams} preset={{ brands: [slug] }} hide={["brand"]} /></div>;
}
