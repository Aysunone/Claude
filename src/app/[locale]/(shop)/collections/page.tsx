import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Image from "next/image";
import { unstable_cache } from "next/cache";
import { getLocale, getTranslations } from "next-intl/server";
import { Crumbs, PageHead } from "@/components/server-ui";
import { db, schema } from "@/db/client";
import { Link } from "@/i18n/routing";
import { pageMeta } from "@/lib/seo";
export async function generateMetadata(): Promise<Metadata> { const [l, t] = await Promise.all([getLocale(), getTranslations("home")]); return pageMeta(l, "/collections", { title: t("collections"), description: t("collectionsLead") }); }
const activeCollections = unstable_cache(() => db.select().from(schema.collections).where(eq(schema.collections.active, true)).orderBy(schema.collections.position), ["collections"], { tags: ["catalog"], revalidate: 300 });
export default async function Page() {
  const [l, t, rows] = await Promise.all([getLocale(), getTranslations("home"), activeCollections()]);
  return <div className="wrap pb-24"><PageHead title={t("collections")} lead={t("collectionsLead")}><Crumbs items={[{ name: t("collections"), href: "/collections" }]} /></PageHead><ul className="space-y-6">{rows.map((c, i) => <li key={c.id}><Link href={`/collections/${c.slug}`} className="group relative isolate flex aspect-[4/3] items-end overflow-hidden bg-[#2a1a17] text-[#fff5e6] md:aspect-[21/9]">{c.imageUrl && <Image src={c.imageUrl} alt="" fill priority={i === 0} sizes="100vw" className="-z-10 object-cover object-[80%_50%] transition-transform duration-[1.6s] ease-silk group-hover:scale-[1.03]" />}<div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#170b0b]/85 via-transparent to-transparent md:bg-gradient-to-r" /><div className="p-6 md:p-12"><h2 className="text-4xl md:text-6xl">{c.title[l]}</h2><p className="mt-3 max-w-[44ch] text-lg">{c.description[l]}</p></div></Link></li>)}</ul></div>;
}
