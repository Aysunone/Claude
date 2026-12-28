import { and, desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Image from "next/image";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { unstable_cache } from "next/cache";
import { notFound } from "next/navigation";
import { cache } from "react";
import { reviewAction } from "@/actions/shop";
import { FreeDelivery } from "@/components/free-delivery";
import { Star } from "@/components/icons";
import { BuyBox, WishButton } from "@/components/product";
import { ProductGrid } from "@/components/product-card";
import { Crumbs, JsonLd } from "@/components/server-ui";
import { Field, Form } from "@/components/ui";
import { db, schema } from "@/db/client";
import { Link } from "@/i18n/routing";
import { localePath, pageMeta } from "@/lib/seo";
import { currentUser } from "@/server/auth";
import { wishlistIds } from "@/server/cart";
import { cachedProduct, listProducts } from "@/server/catalog";
import { getSetting } from "@/server/settings";

type P = { params: Promise<{ slug: string }> };
const load = cache(cachedProduct);
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const [{ slug }, l] = await Promise.all([params, getLocale()]), p = await load(slug);
  return p ? pageMeta(l, `/perfumes/${slug}`, { title: `${p.brand.name} ${p.name}`, description: p.description[l], image: p.images[0]?.url }) : {};
}
const reviewsOf = unstable_cache((productId: string) => db.select({ id: schema.reviews.id, rating: schema.reviews.rating, body: schema.reviews.body, at: schema.reviews.createdAt, who: schema.users.firstName }).from(schema.reviews).innerJoin(schema.users, eq(schema.users.id, schema.reviews.userId)).where(and(eq(schema.reviews.productId, productId), eq(schema.reviews.status, "approved"))).orderBy(desc(schema.reviews.createdAt)).limit(20), ["product-reviews"], { tags: ["reviews"], revalidate: 300 });
const Dots = ({ n, label }: { n: number; label: string }) => <span role="img" aria-label={label} className="flex gap-1.5">{[1, 2, 3, 4, 5].map((i) => <span key={i} className={`h-1.5 w-9 ${i <= n ? "bg-gold" : "bg-line"}`} />)}</span>;

export default async function Page({ params }: P) {
  const { slug } = await params, p = await load(slug);
  if (!p) notFound();
  const [t, tn, tg, tf, ta, ts, td, to, tc, l, fmt, user, wished, loyalty] = await Promise.all([getTranslations("product"), getTranslations("catalog"), getTranslations("gender"), getTranslations("family"), getTranslations("accord"), getTranslations("season"), getTranslations("daypart"), getTranslations("occasion"), getTranslations("conc"), getLocale(), getFormatter(), currentUser(), wishlistIds(), getSetting("loyalty")]);
  const [similar, house, reviews, bought] = await Promise.all([
    listProducts({ notId: p.id, inStock: true }, { perPage: 4, similarTo: { family: p.family, accords: p.accords, gender: p.gender } }), listProducts({ notId: p.id, brands: [p.brand.slug] }, { perPage: 4 }),
    reviewsOf(p.id),
    user ? db.select({ id: schema.orders.id }).from(schema.orders).innerJoin(schema.orderItems, eq(schema.orderItems.orderId, schema.orders.id)).where(and(eq(schema.orders.userId, user.id), eq(schema.orders.status, "delivered"), eq(schema.orderItems.productId, p.id))).limit(1) : [],
  ]);
  const rating = p.ratingCount ? p.ratingSum / p.ratingCount : 0, note = (s: string) => ({ slug: s, name: p.notes[s]?.name[l] ?? s, color: p.notes[s]?.color ?? "#999" }), pyramid = [["top", p.topNotes.map(note)], ["heart", p.heartNotes.map(note)], ["base", p.baseNotes.map(note)]] as const, url = `${process.env.SITE_URL}${localePath(l, `/perfumes/${slug}`)}`;
  const facts: [string, string][] = [[t("family"), tf(p.family)], [t("character"), p.accords.map((x) => ta(x as "fresh")).join(", ")], [t("for"), tg(p.gender)], [t("concentration"), tc(p.concentration)], [t("seasons"), p.seasons.map((x) => ts(x as "spring")).join(", ")], [t("time"), p.dayparts.map((x) => td(x as "day")).join(", ")], [t("occasions"), p.occasions.map((x) => to(x as "gift")).join(", ")]];
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Product", name: `${p.brand.name} ${p.name}`, brand: { "@type": "Brand", name: p.brand.name }, description: p.description[l], image: p.images.map((i) => new URL(i.url, process.env.SITE_URL).href), sku: p.variants[0]?.sku,
        ...(p.ratingCount ? { aggregateRating: { "@type": "AggregateRating", ratingValue: rating.toFixed(1), reviewCount: p.ratingCount } } : {}), offers: p.variants.map((v) => ({ "@type": "Offer", sku: v.sku, price: (v.price / 100).toFixed(2), priceCurrency: "AZN", availability: `https://schema.org/${v.stock ? "InStock" : "OutOfStock"}`, url })) }} />
      <div className={`world-${p.family} bg-[var(--w-bg)] text-w-ink`}>
        <div className="grid lg:grid-cols-[1.15fr_1fr]">
          <div className={`relative aspect-[4/5] max-h-[92svh] w-full overflow-hidden bg-alt lg:sticky lg:top-18 lg:aspect-auto lg:h-[calc(100svh-4.5rem)]`}>
            {p.images[0] && <Image src={p.images[0].url} alt={p.isDemo ? t("imageAlt", { brand: p.brand.name, name: p.name }) : `${p.brand.name} ${p.name}`} fill priority quality={85} sizes="(min-width:1024px) 54vw, 100vw" className="object-cover" />}
            {p.isDemo && <div aria-hidden="true" className="absolute inset-y-0 right-0 hidden w-1/4 bg-gradient-to-l from-[var(--w-bg)] to-transparent lg:block" />}
          </div>
          <div className="px-[clamp(1.25rem,4vw,3.5rem)] py-9 lg:py-14">
            <Crumbs items={[{ name: tn("title"), href: "/perfumes" }, { name: p.brand.name, href: `/brands/${p.brand.slug}` }, { name: p.name, href: `/perfumes/${slug}` }]} />
            <p className="mt-9 text-lg"><Link href={`/brands/${p.brand.slug}`} className="link">{p.brand.name}</Link></p>
            <h1 className="mt-1 text-[clamp(2.6rem,4.8vw,4.6rem)]">{p.name}</h1>
            <p className="mt-3 text-w-soft">{tc(p.concentration)}, {tg(p.gender).toLocaleLowerCase(l)}</p>
            {rating > 0 && <a href="#reviews" className="mt-3 flex items-center gap-2"><Star on width={18} height={18} />{rating.toFixed(1)} <span className="link">{t("reviewCount", { n: p.ratingCount })}</span></a>}
            <p className="mb-8 mt-6 max-w-[54ch] text-lg leading-relaxed">{p.description[l]}</p>
            <section id="details" className="mb-8 scroll-mt-24 border-y border-line py-7"><h2 className="mb-5 text-2xl">{t("info")}</h2>
              <dl className="grid gap-5 sm:grid-cols-2">{([["longevity", p.longevity], ["projection", p.projection]] as const).map(([k, n]) => <div key={k}><dt className="mb-2.5 flex justify-between"><span>{t(k)}</span><span className="tabular-nums text-muted">{t("outOf", { n })}</span></dt><dd><Dots n={n} label={t("outOf", { n })} /></dd></div>)}</dl>
              {pyramid.map(([k, list]) => list.length > 0 && <div key={k} className="mt-5 grid grid-cols-[5rem_1fr] items-baseline gap-3"><h3 className="font-sans text-sm text-muted">{t(k)}</h3><ul className="flex flex-wrap gap-2">{list.map((n) => <li key={n.slug} className="flex items-center gap-2 border border-line bg-alt px-3 py-1.5 text-[.8rem]"><span aria-hidden="true" className="size-2.5 rounded-full" style={{ background: n.color }} /><span className="first-letter:uppercase">{n.name}</span></li>)}</ul></div>)}
            </section>
            <BuyBox brand={p.brand.name} name={p.name} variants={p.variants.map(({ id, sizeMl, price, compareAt, stock }) => ({ id, sizeMl, price, compareAt, stock }))} rateBp={loyalty.rateBp} wish={<WishButton id={p.id} saved={wished.includes(p.id)} />} />
            <FreeDelivery className="mt-5" />
            <dl className="mt-8 border-t border-line pt-3">{facts.filter(([, v]) => v).map(([k, v]) => <div key={k} className="grid grid-cols-[9rem_1fr] gap-4 border-b border-line py-3 last:border-0"><dt className="text-muted">{k}</dt><dd>{v}</dd></div>)}</dl>
            <Link href={`/assistant?ask=${encodeURIComponent(`${p.brand.name} ${p.name}: ${t("askAi")}`)}`} className="link mt-6 inline-block">{t("askAi")}</Link>
            {p.isDemo && <p className="mt-9 border-t border-w-ink/25 pt-5 text-sm leading-relaxed text-w-soft"><strong className="font-semibold text-w-ink">{t("demo")}.</strong> {t("demoBody")}</p>}
          </div>
        </div>
      </div>
      {p.images.length > 1 && <ul className="wrap grid grid-cols-2 gap-4 pt-16 md:grid-cols-4">{p.images.slice(1).map((i) => <li key={i.id} className="relative aspect-[4/5] overflow-hidden"><Image src={i.url} alt="" fill sizes="(min-width:768px) 24vw, 46vw" className="object-cover" /></li>)}</ul>}
      <section className="wrap py-20 md:py-24"><h2 className="mb-9 text-4xl md:text-5xl">{t("similar")}</h2><ProductGrid items={similar.items} /></section>
      {house.items.length > 0 && <section className="wrap pb-20 md:pb-24"><h2 className="mb-9 text-4xl md:text-5xl">{t("sameHouse", { brand: p.brand.name })}</h2><ProductGrid items={house.items} /></section>}
      <section id="reviews" className="wrap grid scroll-mt-24 gap-12 border-t border-line py-20 md:grid-cols-2 md:gap-20">
        <div><h2 className="mb-7 text-4xl md:text-5xl">{t("reviews")}</h2>{reviews.length ? <ul className="space-y-8">{reviews.map((r) => <li key={r.id}><p className="flex text-gold" role="img" aria-label={t("outOf", { n: r.rating })}>{[1, 2, 3, 4, 5].map((x) => <Star key={x} on={x <= r.rating} width={18} height={18} />)}</p><p className="mt-2 whitespace-pre-line">{r.body}</p><p className="mt-1.5 text-sm text-muted">{r.who}, {fmt.dateTime(new Date(r.at), { dateStyle: "medium" })}. {t("verified")}</p></li>)}</ul> : <p className="max-w-[48ch] text-lg text-muted">{t("noReviews")}</p>}</div>
        {bought.length > 0 && <div><h3 className="mb-5 text-2xl">{t("writeReview")}</h3><Form action={reviewAction} submit={t("reviewSend")} done={t("reviewDone")} resetOnDone button="btn"><input type="hidden" name="productId" value={p.id} /><label className="block"><span className="mb-1.5 block text-sm font-medium">{t("yourRating")}</span><select name="rating" className="field" defaultValue="5">{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{t("outOf", { n })}</option>)}</select></label><Field area name="body" label={t("reviewBody")} maxLength={1500} /></Form></div>}
      </section>
    </>
  );
}
