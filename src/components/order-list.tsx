import { sql } from "drizzle-orm";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { db } from "@/db/client";
import { Link } from "@/i18n/routing";
import { formatMoney } from "@/lib/money";
import { orderNumber } from "@/server/orders";
import { Empty } from "./server-ui";
export async function OrderList({ userId, limit = 50 }: { userId: string; limit?: number }) {
  const [t, ts, c, l, fmt, r] = await Promise.all([getTranslations("account"), getTranslations("status"), getTranslations("cart"), getLocale(), getFormatter(), db.execute(sql`select o.id, o.seq, o.status, o.total, o.created_at, (select string_agg(i.brand || ' ' || i.name, ', ') from order_items i where i.order_id = o.id) as items from orders o where o.user_id = ${userId} order by o.created_at desc limit ${limit}`)]);
  const rows = r.rows as { id: string; seq: number; status: "pending"; total: number; created_at: string; items: string }[];
  if (!rows.length) return <Empty title={t("noOrders")}><Link href="/perfumes" className="btn">{c("browse")}</Link></Empty>;
  return <ul className="border-t border-line">{rows.map((o) => <li key={o.id}><Link href={`/order/${o.id}`} className="grid gap-x-6 gap-y-1 border-b border-line py-5 transition-colors hover:bg-surface sm:grid-cols-[9rem_1fr_auto] sm:items-center"><span><span className="block font-medium">{orderNumber(o)}</span><span className="text-sm text-muted">{fmt.dateTime(new Date(o.created_at), { dateStyle: "medium" })}</span></span><span className="truncate text-muted">{o.items}</span><span className="sm:text-right"><span className="block tabular-nums">{formatMoney(o.total, l)}</span><span className="text-sm text-gold">{ts(o.status)}</span></span></Link></li>)}</ul>;
}
