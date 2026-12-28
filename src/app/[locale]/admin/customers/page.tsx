import { and, count, desc, ilike, or, sql } from "drizzle-orm";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { Finder, Head, like, one, PAGE, pageOf, Pager, Table, type Search } from "@/components/admin-ui";
import { db, schema } from "@/db/client";
import { Link } from "@/i18n/routing";
import { formatMoney } from "@/lib/money";
import { requireStaffPage } from "@/server/auth";
export default async function Customers({ searchParams }: { searchParams: Search }) {
  await requireStaffPage("customers");
  const sp = await searchParams, u = schema.users, q = one(sp.q).trim().slice(0, 100), page = pageOf(sp.page), where = and(q ? or(ilike(u.email, like(q)), ilike(u.phone, like(q)), sql`${u.firstName} || ' ' || ${u.lastName} ilike ${like(q)}`) : undefined);
  const [t, tr, l, fmt, rows, [n]] = await Promise.all([getTranslations("admin"), getTranslations("role"), getLocale(), getFormatter(), db.select({ id: u.id, email: u.email, first: u.firstName, last: u.lastName, role: u.role, blocked: u.blocked, at: u.createdAt, orders: sql<number>`(select count(*)::int from orders o where o.user_id = ${u.id})`, spent: sql<number>`(select coalesce(sum(total), 0)::int from orders o where o.user_id = ${u.id} and o.payment_status = 'paid')` }).from(u).where(where).orderBy(desc(u.createdAt)).limit(PAGE).offset((page - 1) * PAGE), db.select({ n: count() }).from(u).where(where)]);
  return <><Head title={t("customers")} /><Finder q={q} /><Table empty={!rows.length && t("noData")} head={[t("name"), t("role"), t("orders"), t("spent"), t("since")]}>{rows.map((r) => <tr key={r.id}><td><Link className="link" href={`/admin/customers/${r.id}`}>{r.first} {r.last}</Link><span className="block text-sm text-muted">{r.email}</span></td><td>{tr(r.role)}{r.blocked && <span className="block text-sm text-bad">{t("blocked")}</span>}</td><td>{r.orders}</td><td className="whitespace-nowrap">{formatMoney(r.spent, l)}</td><td className="whitespace-nowrap">{fmt.dateTime(r.at, { dateStyle: "medium" })}</td></tr>)}</Table><Pager page={page} total={n!.n} path="/admin/customers" query={{ q }} /></>;
}
