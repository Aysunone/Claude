import { asc, sql } from "drizzle-orm";
import { getLocale, getTranslations } from "next-intl/server";
import { Head, Table } from "@/components/admin-ui";
import { db, schema } from "@/db/client";
import { Link } from "@/i18n/routing";
import { requireStaffPage } from "@/server/auth";
export default async function Brands() {
  await requireStaffPage("catalog");
  const b = schema.brands, [t, l, rows] = await Promise.all([getTranslations("admin"), getLocale(), db.select({ id: b.id, name: b.name, country: b.country, active: b.active, n: sql<number>`(select count(*)::int from products p where p.brand_id = ${b.id})` }).from(b).orderBy(asc(b.name))]);
  return <><Head title={t("brands")}><Link className="btn" href="/admin/brands/new">{t("new")}</Link></Head><Table empty={!rows.length && t("noData")} head={[t("name"), t("country"), t("products"), t("status")]}>{rows.map((r) => <tr key={r.id}><td><Link className="link" href={`/admin/brands/${r.id}`}>{r.name}</Link></td><td>{r.country[l]}</td><td>{r.n}</td><td>{r.active ? t("active") : t("hidden")}</td></tr>)}</Table></>;
}
