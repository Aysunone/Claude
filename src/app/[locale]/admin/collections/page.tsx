import { asc, sql } from "drizzle-orm";
import { getLocale, getTranslations } from "next-intl/server";
import { Head, Table } from "@/components/admin-ui";
import { db, schema } from "@/db/client";
import { Link } from "@/i18n/routing";
import { requireStaffPage } from "@/server/auth";
export default async function Collections() {
  await requireStaffPage("catalog");
  const c = schema.collections, [t, l, rows] = await Promise.all([getTranslations("admin"), getLocale(), db.select({ id: c.id, title: c.title, active: c.active, position: c.position, n: sql<number>`(select count(*)::int from collection_products p where p.collection_id = ${c.id})` }).from(c).orderBy(asc(c.position))]);
  return <><Head title={t("collections")}><Link className="btn" href="/admin/collections/new">{t("new")}</Link></Head><Table empty={!rows.length && t("noData")} head={[t("titleField"), t("products"), t("position"), t("status")]}>{rows.map((r) => <tr key={r.id}><td><Link className="link" href={`/admin/collections/${r.id}`}>{r.title[l]}</Link></td><td>{r.n}</td><td>{r.position}</td><td>{r.active ? t("active") : t("hidden")}</td></tr>)}</Table></>;
}
