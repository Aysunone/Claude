import { and, count, desc, eq, ilike, or, sql } from "drizzle-orm";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { Finder, Head, like, one, PAGE, pageOf, Pager, Status, Table, type Search } from "@/components/admin-ui";
import { db, schema } from "@/db/client";
import { Link } from "@/i18n/routing";
import { ORDER_STATUSES, PAYMENT_STATUSES, type OrderStatus } from "@/lib/constants";
import { formatMoney } from "@/lib/money";
import { requireStaffPage } from "@/server/auth";
import { orderNumber } from "@/server/orders";
export default async function Orders({ searchParams }: { searchParams: Search }) {
  await requireStaffPage("orders");
  const sp = await searchParams, o = schema.orders, q = one(sp.q).trim().slice(0, 100), page = pageOf(sp.page), status = ORDER_STATUSES.find((s) => s === one(sp.status)), pay = PAYMENT_STATUSES.find((s) => s === one(sp.pay)), seq = /^(?:anb-?)?0*(\d{1,9})$/i.exec(q)?.[1];
  const where = and(status && eq(o.status, status), pay && eq(o.paymentStatus, pay), q ? or(seq ? eq(o.seq, Number(seq)) : undefined, ilike(o.email, like(q)), ilike(o.phone, like(q)), sql`${o.firstName} || ' ' || ${o.lastName} ilike ${like(q)}`) : undefined);
  const [t, ts, tp, l, fmt, rows, [n]] = await Promise.all([getTranslations("admin"), getTranslations("status"), getTranslations("pay"), getLocale(), getFormatter(), db.select().from(o).where(where).orderBy(desc(o.createdAt)).limit(PAGE).offset((page - 1) * PAGE), db.select({ n: count() }).from(o).where(where)]);
  return (
    <>
      <Head title={t("orders")} />
      <Finder q={q}><select name="status" defaultValue={status ?? ""} aria-label={t("status")} className="field max-w-52"><option value="">{t("status")}: {t("all")}</option>{ORDER_STATUSES.map((s) => <option key={s} value={s}>{ts(s)}</option>)}</select><select name="pay" defaultValue={pay ?? ""} aria-label={t("payment")} className="field max-w-52"><option value="">{t("payment")}: {t("all")}</option>{PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{tp(s)}</option>)}</select></Finder>
      <Table empty={!rows.length && t("noData")} head={[t("number"), t("date"), t("customer"), t("status"), t("payment"), t("total")]}>{rows.map((r) => <tr key={r.id}><td><Link className="link whitespace-nowrap" href={`/admin/orders/${r.id}`}>{orderNumber(r)}</Link></td><td className="whitespace-nowrap">{fmt.dateTime(r.createdAt, { dateStyle: "medium", timeStyle: "short" })}</td><td>{r.firstName} {r.lastName}<span className="block text-sm text-muted">{r.phone}</span></td><td><Status s={r.status as OrderStatus} /></td><td>{tp(r.paymentStatus)}</td><td className="whitespace-nowrap">{formatMoney(r.total, l)}</td></tr>)}</Table>
      <Pager page={page} total={n!.n} path="/admin/orders" query={{ q, status: status ?? "", pay: pay ?? "" }} />
    </>
  );
}
