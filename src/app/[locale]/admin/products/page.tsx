import { and, asc, count, eq, sql } from "drizzle-orm";
import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { Finder, Head, one, PAGE, pageOf, Pager, Table, type Search } from "@/components/admin-ui";
import { db, schema } from "@/db/client";
import { Link } from "@/i18n/routing";
import { formatMoney } from "@/lib/money";
import { fold } from "@/lib/text";
import { requireStaffPage } from "@/server/auth";
export default async function Products({ searchParams }: { searchParams: Search }) {
  await requireStaffPage("catalog");
  const sp = await searchParams, q = one(sp.q).slice(0, 100), page = pageOf(sp.page), { products: p, brands: b } = schema;
  const where = and(...fold(q).split(" ").filter(Boolean).map((w) => sql`${p.searchText} like ${`%${w}%`}`));
  const [t, l, rows, [n]] = await Promise.all([getTranslations("admin"), getLocale(),
    db.select({ id: p.id, name: p.name, brand: b.name, active: p.active, isDemo: p.isDemo, image: sql<string | null>`(select url from product_images i where i.product_id = ${p.id} order by position limit 1)`, min: sql<number | null>`(select min(price) from variants v where v.product_id = ${p.id})`, stock: sql<number>`(select coalesce(sum(stock), 0)::int from variants v where v.product_id = ${p.id})` }).from(p).innerJoin(b, eq(b.id, p.brandId)).where(where).orderBy(asc(b.name), asc(p.name)).limit(PAGE).offset((page - 1) * PAGE),
    db.select({ n: count() }).from(p).where(where)]);
  return (
    <>
      <Head title={t("products")}><Link className="btn" href="/admin/products/new">{t("new")}</Link></Head>
      <Finder q={q} />
      <Table empty={!rows.length && t("noData")} head={[t("image"), t("name"), t("priceAzn"), t("stock"), t("status")]}>{rows.map((r) => <tr key={r.id}><td><span className="relative block h-16 w-12 overflow-hidden bg-line">{r.image && <Image src={r.image} alt="" fill sizes="48px" className="object-cover" />}</span></td><td><Link className="hover:underline" href={`/admin/products/${r.id}`}><span className="block text-sm text-muted">{r.brand}</span>{r.name}</Link></td><td className="whitespace-nowrap">{r.min ? formatMoney(r.min, l) : "–"}</td><td className={r.stock ? "" : "text-bad"}>{r.stock}</td><td>{r.active ? t("active") : t("hidden")}{r.isDemo && <span className="block text-sm text-muted">Demo</span>}</td></tr>)}</Table>
      <Pager page={page} total={n!.n} path="/admin/products" query={{ q }} />
    </>
  );
}
