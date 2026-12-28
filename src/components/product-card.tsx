import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { formatMoney } from "@/lib/money";
import { wishlistIds } from "@/server/cart";
import type { Card } from "@/server/catalog";
import { WishButton } from "./product";

const badge = "border border-line bg-bg/95 px-2 py-1 text-[.62rem] font-medium uppercase leading-tight tracking-[.14em] text-ink";
export async function ProductCard({ p, priority, sizes = "(min-width:1280px) 22vw, (min-width:768px) 30vw, 46vw" }: { p: Card; priority?: boolean; sizes?: string }) {
  const [t, tc, tf, locale, wished] = await Promise.all([getTranslations("product"), getTranslations("conc"), getTranslations("family"), getLocale(), wishlistIds()]);
  return (
    <article className="group relative flex h-full flex-col">
      <div className="relative aspect-[3/4] overflow-hidden border border-line/70 bg-alt">
        <Link href={`/perfumes/${p.slug}`} tabIndex={-1} aria-hidden="true" className="absolute inset-0">{p.image && <Image src={p.image} alt="" fill sizes={sizes} priority={priority} className={`object-cover transition-transform duration-[640ms] ease-silk group-hover:scale-[1.045] ${p.inStock ? "" : "opacity-60"}`} />}</Link>
        <div className="pointer-events-none absolute left-3.5 top-3.5 flex flex-col items-start gap-1.5">{p.compareAt && <span className={`${badge} border-[#4a1c24]! bg-[#4a1c24]! text-[#faf8f4]!`}>−{Math.round((1 - p.price / p.compareAt) * 100)}%</span>}{!p.inStock ? <span className={badge}>{t("soldOut")}</span> : p.isNew && !p.compareAt && <span className={badge}>{t("new")}</span>}</div>
        <WishButton id={p.id} saved={wished.includes(p.id)} className="absolute right-2 top-2 z-10" round />
        {p.inStock && <Link href={`/perfumes/${p.slug}#details`} aria-label={`${t("order")}: ${p.name}`} className="absolute inset-x-2 bottom-2 z-10 flex min-h-11 items-center justify-center bg-[#1c1b19]/92 px-2 text-[.65rem] font-medium uppercase leading-tight tracking-[.12em] text-[#faf8f4] backdrop-blur-sm transition duration-[380ms] ease-silk hover:bg-[#4a1c24] md:inset-x-3.5 md:bottom-3.5 pointer-fine:translate-y-2 pointer-fine:opacity-0 pointer-fine:group-hover:translate-y-0 pointer-fine:group-hover:opacity-100 focus-visible:translate-y-0! focus-visible:opacity-100!">{t("order")}</Link>}
      </div>
      <div className="flex flex-1 flex-col gap-1 pt-4">
        <p className="flex items-center justify-between gap-2"><span lang="en" className="eyebrow truncate tracking-[.16em]!">{p.brand}</span><span className="shrink-0 text-[.6875rem] text-muted max-md:hidden">{tf(p.family)}</span></p>
        <h3 className="mt-0.5 text-[1.18rem] font-medium leading-tight md:text-[1.38rem]"><Link href={`/perfumes/${p.slug}`} className="transition-colors hover:text-wine">{p.name}</Link></h3>
        <p className="text-xs text-muted">{tc(p.concentration as "edp")}</p>
        <p className="flex items-center gap-2 text-xs text-muted">{t("longevity")}<span role="img" aria-label={t("outOf", { n: p.longevity })} className="flex gap-0.5">{[1, 2, 3, 4, 5].map((i) => <span key={i} className={`h-1 w-3 ${i <= p.longevity ? "bg-gold" : "bg-line"}`} />)}</span></p>
        <p className="mt-auto flex items-baseline justify-between gap-2 pt-2 tabular-nums"><span className="flex flex-wrap items-baseline gap-x-2"><span className="text-sm font-medium">{formatMoney(p.price, locale)}</span>{p.compareAt && <s className="text-xs text-muted">{formatMoney(p.compareAt, locale)}</s>}</span><span className="shrink-0 text-[.6875rem] text-muted">{t("ml", { n: p.sizeMl })}</span></p>
      </div>
    </article>
  );
}
export const gridCls = "grid grid-cols-2 gap-x-4 gap-y-9 md:gap-x-[clamp(1.25rem,2.2vw,2rem)]";
export function ProductGrid({ items, eager = 0, className = "md:grid-cols-3 lg:grid-cols-4" }: { items: Card[]; eager?: number; className?: string }) {
  return <ul className={`${gridCls} ${className}`}>{items.map((p, i) => <li key={p.id}><ProductCard p={p} priority={i < eager} /></li>)}</ul>;
}
