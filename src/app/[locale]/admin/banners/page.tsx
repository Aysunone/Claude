import { asc } from "drizzle-orm";
import { getLocale, getTranslations } from "next-intl/server";
import { Head, Table } from "@/components/admin-ui";
import { db, schema } from "@/db/client";
import { Link } from "@/i18n/routing";
import { requireStaffPage } from "@/server/auth";
export default async function Banners() {
  await requireStaffPage("site");
  const b = schema.banners, [t, l, rows] = await Promise.all([getTranslations("admin"), getLocale(), db.select().from(b).orderBy(asc(b.placement), asc(b.position))]);
  return <><Head title={t("banners")}><Link className="btn" href="/admin/banners/new">{t("new")}</Link></Head><Table empty={!rows.length && t("noData")} head={[t("titleField"), t("placement"), t("link"), t("status")]}>{rows.map((r) => <tr key={r.id}><td><Link className="link" href={`/admin/banners/${r.id}`}>{r.title[l]}</Link></td><td>{t(r.placement as "hero")}</td><td>{r.href}</td><td>{r.active ? t("active") : t("hidden")}</td></tr>)}</Table></>;
}
