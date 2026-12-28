import { and, desc, eq, sql } from "drizzle-orm";
import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { unstable_cache } from "next/cache";
import { AskForm } from "@/components/ask-form";
import { Hero } from "@/components/hero";
import { Spark, Star } from "@/components/icons";
import { ProductGrid } from "@/components/product-card";
import { JsonLd } from "@/components/server-ui";
import { ShopReviewForm } from "@/components/shop-review-form";
import { db, schema } from "@/db/client";
import { Link } from "@/i18n/routing";
import { SHOP_NAME, type Locale } from "@/lib/constants";
import { localePath } from "@/lib/seo";
import { searchProducts } from "@/server/catalog";
import type { Metadata } from "next";

export async function generateMetadata(): Promise<Metadata> {
  const l = (await getLocale()) as Locale;
  return { alternates: { canonical: localePath(l, "/"), languages: { az: "/", ru: "/ru", en: "/en", "x-default": "/" } } };
}
const load = unstable_cache(async () => {
  const [sold, fresh, collections, promo, reviews, shopReviews] = await Promise.all([
    db.execute(sql`select count(*)::int n from products where sold_count > 0 and active`), searchProducts({ inStock: true }, { sort: "newest", perPage: 4 }),
    db.select().from(schema.collections).where(eq(schema.collections.active, true)).orderBy(schema.collections.position).limit(4),
    db.select().from(schema.banners).where(and(eq(schema.banners.placement, "promo"), eq(schema.banners.active, true))).orderBy(schema.banners.position).limit(1),
    db.select({ id: schema.reviews.id, rating: schema.reviews.rating, body: schema.reviews.body, who: schema.users.firstName, name: schema.products.name, slug: schema.products.slug }).from(schema.reviews).innerJoin(schema.users, eq(schema.users.id, schema.reviews.userId)).innerJoin(schema.products, eq(schema.products.id, schema.reviews.productId)).where(and(eq(schema.reviews.status, "approved"), sql`${schema.reviews.rating} >= 4`)).orderBy(desc(schema.reviews.createdAt)).limit(3),
    db.select().from(schema.shopReviews).where(eq(schema.shopReviews.status, "approved")).orderBy(desc(schema.shopReviews.createdAt)).limit(6),
  ]);
  // Until real orders exist this row is an editorial pick, and it is titled that way.
  const real = (sold.rows[0] as { n: number }).n >= 4;
  return { real, best: (await searchProducts(real ? { inStock: true } : { inStock: true, featured: true }, { perPage: 8 })).items, fresh: fresh.items, collections, promo: promo[0] ?? null, reviews: [...shopReviews.map((r) => ({ id: r.id, rating: r.rating, body: r.body, who: r.name, name: r.perfume, slug: "" })), ...reviews].slice(0, 6) };
}, ["home-options"], { tags: ["catalog", "banners", "reviews"], revalidate: 300 });

const Head = ({ title, href, cta }: { title: string; href?: string; cta?: string }) => <div className="mb-9 flex flex-wrap items-end justify-between gap-4"><h2 className="text-4xl md:text-5xl">{title}</h2>{href && <Link href={href} className="link">{cta}</Link>}</div>;

export default async function Home() {
  const [t, a, n, l, d] = await Promise.all([getTranslations("home"), getTranslations("ai"), getTranslations("nav"), getLocale(), load()]);
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [{ "@type": "Organization", name: SHOP_NAME, url: process.env.SITE_URL, logo: `${process.env.SITE_URL}/icon.svg` }, { "@type": "WebSite", name: SHOP_NAME, url: process.env.SITE_URL, inLanguage: l, potentialAction: { "@type": "SearchAction", target: `${process.env.SITE_URL}/perfumes?q={q}`, "query-input": "required name=q" } }] }} />
      <Hero />
      <section className="wrap py-20 md:py-28"><Head title={t(d.real ? "bestSellers" : "curated")} href={d.real ? "/best-sellers" : "/perfumes"} cta={t("viewAll")} /><ProductGrid items={d.best} /></section>

      <section className="wrap pb-20 md:pb-28">
        <Head title={t("collections")} href="/collections" cta={t("viewAll")} />
        <div className="grid gap-4 md:grid-cols-12 md:gap-6">{d.collections.map((c, i) => (
          <Link key={c.id} href={`/collections/${c.slug}`} className={`reveal group relative isolate block overflow-hidden bg-[#2a1a17] text-[#fff5e6] ${["aspect-[4/3] md:col-span-7 md:aspect-[16/10]", "aspect-[4/3] md:col-span-5 md:aspect-auto", "aspect-[4/3] md:col-span-5 md:aspect-auto", "aspect-[4/3] md:col-span-7 md:aspect-[16/10]"][i]}`}>
            {c.imageUrl && <Image src={c.imageUrl} alt="" fill sizes="(min-width:768px) 58vw, 100vw" className="-z-10 object-cover object-[80%_50%] transition-transform duration-[1.6s] ease-silk group-hover:scale-105" />}
            <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#170b0b]/85 via-[#170b0b]/20 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6 md:p-8"><h3 className="text-3xl md:text-4xl">{c.title[l]}</h3><p className="mt-2 max-w-[42ch]">{c.description[l]}</p></div>
          </Link>))}</div>
      </section>

      <section className="relative isolate overflow-hidden bg-[#1c1b19] text-[#faf8f4]">
        <Image src="/art/editorial-atelier.jpg" alt="" fill sizes="100vw" className="-z-10 object-cover opacity-45" /><div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#1c1b19] via-[#1c1b19]/85 to-[#1c1b19]/45" />
        <div className="wrap grid items-center gap-12 py-20 md:py-28 lg:grid-cols-[1fr_1.05fr] lg:gap-20">
          <div><p className="caps flex items-center gap-2.5 text-[#c5ad82]"><Spark width={17} height={17} />{t("aiPill")}</p><h2 className="mt-5 text-4xl md:text-6xl">{t("aiTitle")}</h2><p className="mt-5 max-w-[48ch] text-base text-[#e8dfd1] md:text-lg">{t("aiBody")}</p>
            <ol className="mt-9 space-y-4 border-t border-[#e8dfd1]/20 pt-7">{(["aiStep1", "aiStep2", "aiStep3"] as const).map((k, i) => <li key={k} className="grid grid-cols-[2rem_1fr] items-baseline"><span className="font-display text-2xl text-[#c5ad82]">{i + 1}</span><span className="text-[#e8dfd1]">{t(k)}</span></li>)}</ol></div>
          <AskForm placeholder={t("aiPlaceholder")} send={t("aiSend")} label={n("assistant")} examplesLabel={t("aiExamples")} examples={[a("ex1"), a("ex2"), a("ex3"), a("ex4")]} />
        </div>
      </section>

      <section className="wrap py-20 md:py-28"><Head title={t("newIn")} href="/new" cta={t("viewAll")} /><ProductGrid items={d.fresh} /></section>

      {d.promo && <section className="relative isolate overflow-hidden bg-[#561417] text-[#fbe8cb]">{d.promo.imageUrl && <Image src={d.promo.imageUrl} alt="" fill sizes="100vw" className="-z-10 object-cover object-[80%_50%] opacity-80" />}<div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#4a1013] via-[#4a1013]/75 to-transparent" /><div className="wrap py-24 md:py-32"><h2 className="max-w-[14ch] text-4xl md:text-6xl">{d.promo.title[l]}</h2><p className="mt-4 max-w-[44ch] text-lg">{d.promo.body[l]}</p><Link href={d.promo.href} className="btn mt-8 bg-[#fbe8cb] text-[#3d0d10]">{d.promo.cta[l]}</Link></div></section>}

      <section id="reviews" className="wrap grid items-start gap-14 py-20 md:py-28 lg:grid-cols-2 lg:gap-24">
        <div><h2 className="text-4xl md:text-5xl">{t("reviews")}</h2>{d.reviews.length ? <ul className="mt-6 space-y-7">{d.reviews.map((r) => <li key={r.id}><p className="flex text-gold" role="img" aria-label={`${r.rating}/5`}>{[1, 2, 3, 4, 5].map((x) => <Star key={x} on={x <= r.rating} width={18} height={18} />)}</p><blockquote className="mt-2 break-words font-display text-xl leading-snug">{r.body.length > 260 ? `${r.body.slice(0, 260)}…` : r.body}</blockquote><p className="mt-2 text-muted">{r.who}{r.name && ", "}{r.slug ? <Link href={`/perfumes/${r.slug}`} className="link">{r.name}</Link> : r.name}</p></li>)}</ul> : <p className="mt-5 max-w-[46ch] text-lg text-muted">{t("reviewsEmpty")}</p>}</div>
        <div><h2 className="mb-6 text-3xl md:text-4xl">{t("reviewWrite")}</h2><ShopReviewForm /></div>
      </section>
    </>
  );
}
