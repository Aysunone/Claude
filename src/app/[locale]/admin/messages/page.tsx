import { asc, count, desc } from "drizzle-orm";
import { getFormatter, getTranslations } from "next-intl/server";
import { setHandled } from "@/actions/admin";
import { Act } from "@/components/admin";
import { Head, PAGE, pageOf, Pager, type Search } from "@/components/admin-ui";
import { db, schema } from "@/db/client";
import { requireStaffPage } from "@/server/auth";
export default async function Messages({ searchParams }: { searchParams: Search }) {
  await requireStaffPage("messages");
  const page = pageOf((await searchParams).page), m = schema.contactMessages, [t, fmt, rows, [n], [subs]] = await Promise.all([getTranslations("admin"), getFormatter(), db.select().from(m).orderBy(asc(m.handled), desc(m.createdAt)).limit(PAGE).offset((page - 1) * PAGE), db.select({ n: count() }).from(m), db.select({ n: count() }).from(schema.newsletter)]);
  return <><Head title={t("messages")}><p className="text-muted">{t("subscribers", { n: subs!.n })}</p></Head>{rows.length ? <ul>{rows.map((x) => <li key={x.id} className={`grid gap-4 border-t border-line py-6 md:grid-cols-[1fr_auto] ${x.handled ? "text-muted" : ""}`}><div><p className="font-medium">{x.name}</p><p className="text-sm text-muted"><a className="link" href={`mailto:${x.email}`}>{x.email}</a>{x.phone && `, ${x.phone}`}, {fmt.dateTime(x.createdAt, { dateStyle: "medium", timeStyle: "short" })}</p><p className="mt-2 max-w-[70ch] whitespace-pre-wrap break-words">{x.body}</p></div><div><Act run={setHandled.bind(null, x.id, !x.handled)}>{x.handled ? t("reopen") : t("handled")}</Act></div></li>)}</ul> : <p className="border-t border-line py-10 text-muted">{t("noData")}</p>}<Pager page={page} total={n!.n} path="/admin/messages" query={{}} /></>;
}
