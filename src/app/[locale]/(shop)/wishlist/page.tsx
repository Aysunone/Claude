import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { ProductGrid } from "@/components/product-card";
import { Empty, PageHead } from "@/components/server-ui";
import { Link } from "@/i18n/routing";
import { pageMeta } from "@/lib/seo";
import { wishlistIds } from "@/server/cart";
import { searchProducts } from "@/server/catalog";
export async function generateMetadata(): Promise<Metadata> { const [l, t] = await Promise.all([getLocale(), getTranslations("nav")]); return pageMeta(l, "/wishlist", { title: t("wishlist"), noindex: true }); }
export default async function Page() {
  const [t, c, ids] = await Promise.all([getTranslations("nav"), getTranslations("cart"), wishlistIds()]), items = ids.length ? (await searchProducts({ ids: ids.slice(0, 100) }, { perPage: 60 })).items : [];
  return <div className="wrap pb-24"><PageHead title={t("wishlist")} />{items.length ? <ProductGrid items={items} eager={4} /> : <Empty title={c("wishEmpty")} body={c("wishBody")}><Link href="/perfumes" className="btn">{c("browse")}</Link></Empty>}</div>;
}
