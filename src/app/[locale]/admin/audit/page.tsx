import { count, desc, eq } from "drizzle-orm";
import { getFormatter, getTranslations } from "next-intl/server";
import { Head, PAGE, pageOf, Pager, Table, type Search } from "@/components/admin-ui";
import { db, schema } from "@/db/client";
import { requireStaffPage } from "@/server/auth";
export default async function Audit({ searchParams }: { searchParams: Search }) {
  await requireStaffPage("audit");
  const page = pageOf((await searchParams).page), a = schema.auditLogs, [t, fmt, rows, [n]] = await Promise.all([getTranslations("admin"), getFormatter(), db.select({ a, who: schema.users.email }).from(a).leftJoin(schema.users, eq(schema.users.id, a.actorId)).orderBy(desc(a.id)).limit(PAGE).offset((page - 1) * PAGE), db.select({ n: count() }).from(a)]);
  return <><Head title={t("audit")} /><Table empty={!rows.length && t("noData")} head={[t("date"), t("who"), t("what"), t("entity")]}>{rows.map((r) => <tr key={r.a.id}><td className="whitespace-nowrap">{fmt.dateTime(r.a.createdAt, { dateStyle: "medium", timeStyle: "medium" })}</td><td>{r.who ?? "–"}</td><td>{r.a.action}</td><td>{r.a.entity}<span className="block max-w-[50ch] truncate text-sm text-muted">{r.a.entityId} {r.a.data ? JSON.stringify(r.a.data) : ""}</span></td></tr>)}</Table><Pager page={page} total={n!.n} path="/admin/audit" query={{}} /></>;
}
