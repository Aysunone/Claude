import type { Metadata } from "next";
import Image from "next/image";
import { sql } from "drizzle-orm";
import { unstable_cache } from "next/cache";
import { getLocale, getTranslations } from "next-intl/server";
import { Crumbs, PageHead } from "@/components/server-ui";
import { db } from "@/db/client";
import { Link } from "@/i18n/routing";
import { pageMeta } from "@/lib/seo";
export async function generateMetadata(): Promise<Metadata> { const [l, t] = await Promise.all([getLocale(), getTranslations("catalog")]); return pageMeta(l, "/brands", { title: t("brandsTitle"), description: t("brandsLead") }); }
const brandCards = unstable_cache(async () => (await db.execute(sql`select b.slug, b.name, b.country, count(p.id)::int n, coalesce(b.image_url, (select i.url from product_images i join products x on x.id = i.product_id where x.brand_id = b.id and x.active order by i.position, x.featured desc, x.sold_count desc, x.name limit 1)) image from brands b left join products p on p.brand_id = b.id and p.active where b.active group by b.id having count(p.id) > 0 order by b.name`)).rows as { slug: string; name: string; country: Record<string, string>; n: number; image: string | null }[], ["brand-cards-2"], { tags: ["catalog"], revalidate: 300 });
export default async function Page() {
  const [l, t] = await Promise.all([getLocale(), getTranslations("catalog")]);
  const rows = await brandCards();
  return <div className="wrap pb-24"><PageHead title={t("brandsTitle")} lead={t("brandsLead")}><Crumbs items={[{ name: t("brandsTitle"), href: "/brands" }]} /></PageHead>
    <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6 xl:grid-cols-4">{rows.map((b, i) => <li key={b.slug}><Link href={`/brands/${b.slug}`} className="group block"><span className="relative block aspect-[4/5] overflow-hidden border border-line/70 bg-white">{b.image && <Image src={b.image} alt="" fill priority={i < 4} sizes="(min-width:1280px) 22vw, (min-width:768px) 30vw, 46vw" className="object-cover transition-transform duration-[640ms] ease-silk group-hover:scale-[1.045]" />}</span><span className="mt-4 block break-words font-display text-2xl leading-tight group-hover:text-wine md:text-3xl">{b.name}</span><span className="mt-1 block text-sm text-muted">{b.country[l]}, {t("count", { n: b.n })}</span></Link></li>)}</ul></div>;
}
