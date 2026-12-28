import { and, asc, count, desc, eq, gte, sql } from "drizzle-orm";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { Bars, Head, Section, Status, Table } from "@/components/admin-ui";
import { db, schema } from "@/db/client";
import { Link } from "@/i18n/routing";
import { can } from "@/lib/constants";
import { formatMoney } from "@/lib/money";
import { requireStaffPage } from "@/server/auth";
import { orderNumber } from "@/server/orders";
export default async function Overview() {
  const me = await requireStaffPage("overview"), { orders, products, brands, variants, users } = schema, since = new Date(Date.now() - 30 * 864e5), paid = eq(orders.paymentStatus, "paid"), money = can(me.role, "orders");
  const [t, l, fmt, [s], [c], months, best, low, recent] = await Promise.all([
    getTranslations("admin"), getLocale(), getFormatter(),
    db.select({ revenue: sql<number>`coalesce(sum(total) filter (where payment_status = 'paid'), 0)::int`, paidN: sql<number>`(count(*) filter (where payment_status = 'paid'))::int`, n: count(), revenue30: sql<number>`coalesce(sum(total) filter (where payment_status = 'paid' and created_at >= ${since.toISOString()}::timestamptz), 0)::int`, n30: sql<number>`(count(*) filter (where created_at >= ${since.toISOString()}::timestamptz))::int` }).from(orders),
    db.select({ n: count(), n30: sql<number>`(count(*) filter (where created_at >= ${since.toISOString()}::timestamptz))::int` }).from(users).where(eq(users.role, "customer")),
    db.select({ m: sql<string>`to_char(created_at at time zone 'Asia/Baku', 'YYYY-MM')`, v: sql<number>`sum(total)::int` }).from(orders).where(and(paid, gte(orders.createdAt, new Date(Date.now() - 366 * 864e5)))).groupBy(sql`1`),
    db.select({ id: products.id, name: products.name, brand: brands.name, n: products.soldCount }).from(products).innerJoin(brands, eq(brands.id, products.brandId)).where(sql`${products.soldCount} > 0`).orderBy(desc(products.soldCount)).limit(6),
    db.select({ id: products.id, name: products.name, brand: brands.name, ml: variants.sizeMl, stock: variants.stock }).from(variants).innerJoin(products, eq(products.id, variants.productId)).innerJoin(brands, eq(brands.id, products.brandId)).where(sql`${variants.stock} <= 3 and ${products.active}`).orderBy(asc(variants.stock), asc(products.name)).limit(8),
    money ? db.select().from(orders).orderBy(desc(orders.createdAt)).limit(8) : [],
  ]);
  const by = new Map(months.map((m) => [m.m, m.v])), now = new Date(), series = Array.from({ length: 12 }, (_, i) => { const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11 + i, 15)); return { label: fmt.dateTime(d, { month: "narrow" }), full: fmt.dateTime(d, { month: "long", year: "numeric" }), value: (by.get(d.toISOString().slice(0, 7)) ?? 0) / 100 }; });
  const tiles = [...(money ? [[t("revenue"), formatMoney(s!.revenue, l), formatMoney(s!.revenue30, l)], [t("ordersCount"), fmt.number(s!.n), fmt.number(s!.n30)], [t("average"), s!.paidN ? formatMoney(Math.round(s!.revenue / s!.paidN), l) : "–", null]] : []), [t("customersCount"), fmt.number(c!.n), fmt.number(c!.n30)]] as [string, string, string | null][];
  const item = (p: { id: string; name: string; brand: string }) => can(me.role, "catalog") ? <Link className="hover:underline" href={`/admin/products/${p.id}`}>{p.brand} {p.name}</Link> : <>{p.brand} {p.name}</>;
  return (
    <>
      <Head title={t("overview")} />
      <dl className="grid grid-cols-2 gap-x-8 gap-y-8 xl:grid-cols-4">{tiles.map(([k, v, r]) => <div key={k}><dt className="text-sm text-muted">{k}</dt><dd className="mt-1 font-display text-3xl md:text-4xl">{v}</dd>{r && <dd className="mt-1 text-sm text-muted">{t("last30", { v: r })}</dd>}</div>)}</dl>
      <div className="mt-12 space-y-12">
        {money && <Bars rows={series} title={t("monthly")} format={(n) => fmt.number(n, { maximumFractionDigits: 0 })} table={t("table")} />}
        <div className="grid gap-12 xl:grid-cols-2">
          <Section title={t("bestSelling")}>{best.length ? <ul>{best.map((p) => <li key={p.id} className="flex justify-between gap-4 border-b border-line py-3"><span>{item(p)}</span><span className="shrink-0 tabular-nums text-muted">{t("sold", { n: p.n })}</span></li>)}</ul> : <p className="text-muted">{t("noData")}</p>}</Section>
          <Section title={t("lowStock")}>{low.length ? <ul>{low.map((p) => <li key={`${p.id}${p.ml}`} className="flex justify-between gap-4 border-b border-line py-3"><span>{item(p)}, {p.ml} ml</span><span className={`shrink-0 tabular-nums ${p.stock ? "text-muted" : "text-bad"}`}>{t("left", { n: p.stock })}</span></li>)}</ul> : <p className="text-muted">{t("noData")}</p>}</Section>
        </div>
        {money && <Section title={t("recent")}><Table empty={!recent.length && t("noData")} head={[t("number"), t("date"), t("customer"), t("status"), t("total")]}>{recent.map((o) => <tr key={o.id}><td><Link className="link whitespace-nowrap" href={`/admin/orders/${o.id}`}>{orderNumber(o)}</Link></td><td className="whitespace-nowrap">{fmt.dateTime(o.createdAt, { dateStyle: "medium" })}</td><td>{o.firstName} {o.lastName}</td><td><Status s={o.status} /></td><td className="whitespace-nowrap">{formatMoney(o.total, l)}</td></tr>)}</Table></Section>}
      </div>
    </>
  );
}
