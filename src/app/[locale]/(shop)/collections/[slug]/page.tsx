import { and, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { unstable_cache } from "next/cache";
import { notFound } from "next/navigation";
import { cache } from "react";
import { CatalogSection, type SP } from "@/components/catalog-page";
import { Crumbs } from "@/components/server-ui";
import { db, schema } from "@/db/client";
import { pageMeta } from "@/lib/seo";
type P = { params: Promise<{ slug: string }>; searchParams: SP };
const load = cache(unstable_cache(async (slug: string) => (await db.select().from(schema.collections).where(and(eq(schema.collections.slug, slug), eq(schema.collections.active, true))))[0] ?? null, ["collections-by-slug"], { tags: ["catalog"], revalidate: 300 }));
export async function generateMetadata({ params, searchParams }: P): Promise<Metadata> { const [{ slug }, l, sp] = await Promise.all([params, getLocale(), searchParams]), c = await load(slug); return c ? pageMeta(l, `/collections/${slug}`, { title: c.title[l], description: c.description[l], image: c.imageUrl, noindex: Object.keys(sp).length > 0 }) : {}; }
export default async function Page({ params, searchParams }: P) {
  const { slug } = await params, [c, l, t] = await Promise.all([load(slug), getLocale(), getTranslations("home")]);
  if (!c) notFound();
  return <><header className="relative isolate mb-10 flex min-h-[60svh] flex-col justify-between overflow-hidden bg-[#2a1a17] text-[#fff5e6]">{c.imageUrl && <Image src={c.imageUrl} alt="" fill priority sizes="100vw" className="-z-10 object-cover object-[80%_50%]" />}<div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#170b0b]/85 via-[#170b0b]/45 to-transparent" /><div className="wrap pt-8"><Crumbs items={[{ name: t("collections"), href: "/collections" }, { name: c.title[l], href: `/collections/${slug}` }]} /></div><div className="wrap pb-12"><h1 className="text-5xl md:text-7xl">{c.title[l]}</h1><p className="mt-4 max-w-[44ch] text-lg">{c.description[l]}</p></div></header><div className="wrap"><CatalogSection path={`/collections/${slug}`} sp={searchParams} preset={{ collection: slug }} /></div></>;
}
