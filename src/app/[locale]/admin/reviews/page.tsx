import { count, desc, eq } from "drizzle-orm";
import { getFormatter, getTranslations } from "next-intl/server";
import { moderate, moderateShop } from "@/actions/admin";
import { Act } from "@/components/admin";
import { Head, one, PAGE, pageOf, Pager, type Search } from "@/components/admin-ui";
import { db, schema } from "@/db/client";
import { Link } from "@/i18n/routing";
import { requireStaffPage } from "@/server/auth";
export default async function Reviews({ searchParams }: { searchParams: Search }) {
  await requireStaffPage("catalog");
  const sp = await searchParams, tabs = ["pending", "approved", "rejected"] as const, s = tabs.find((x) => x === one(sp.status)) ?? "pending", page = pageOf(sp.page), { reviews: r, products: p, users: u, shopReviews: v } = schema;
  const [t, fmt, rows, [n], shop, [m]] = await Promise.all([getTranslations("admin"), getFormatter(), db.select({ id: r.id, rating: r.rating, body: r.body, at: r.createdAt, product: p.name, slug: p.slug, who: u.firstName }).from(r).innerJoin(p, eq(p.id, r.productId)).innerJoin(u, eq(u.id, r.userId)).where(eq(r.status, s)).orderBy(desc(r.createdAt)).limit(PAGE).offset((page - 1) * PAGE), db.select({ n: count() }).from(r).where(eq(r.status, s)), db.select().from(v).where(eq(v.status, s)).orderBy(desc(v.createdAt)).limit(PAGE).offset((page - 1) * PAGE), db.select({ n: count() }).from(v).where(eq(v.status, s))]);
  return (
    <>
      <Head title={t("reviews")} />
      <nav className="mb-8 flex gap-6">{tabs.map((x) => <Link key={x} href={`/admin/reviews?status=${x}`} aria-current={x === s ? "page" : undefined} className="py-2 text-muted decoration-gold decoration-2 underline-offset-8 aria-[current]:text-ink aria-[current]:underline">{t(`${x}Reviews`)}</Link>)}</nav>
      <h2 className="mb-4 text-2xl">{t("shopReviews")}</h2>
      {shop.length ? <ul className="mb-14">{shop.map((x) => <li key={x.id} className="grid gap-4 border-t border-line py-6 md:grid-cols-[1fr_auto]"><div className="min-w-0"><p className="text-sm text-muted">{x.name}{x.perfume && `, ${x.perfume}`}, {fmt.dateTime(x.createdAt, { dateStyle: "medium" })}</p><p className="mt-1 font-medium">{x.rating} / 5</p><p className="mt-1 max-w-[70ch] whitespace-pre-wrap break-words">{x.body}</p></div><div className="flex items-start gap-3">{s !== "approved" && <Act run={moderateShop.bind(null, x.id, "approved")}>{t("approve")}</Act>}{s !== "rejected" && <Act className="link min-h-12 px-2 text-muted" run={moderateShop.bind(null, x.id, "rejected")}>{t("reject")}</Act>}</div></li>)}</ul> : <p className="mb-14 border-t border-line py-10 text-muted">{t("noData")}</p>}
      <h2 className="mb-4 text-2xl">{t("productReviews")}</h2>
      {rows.length ? <ul>{rows.map((x) => <li key={x.id} className="grid gap-4 border-t border-line py-6 md:grid-cols-[1fr_auto]"><div><p className="text-sm text-muted"><Link className="link" href={`/perfumes/${x.slug}`}>{x.product}</Link>, {x.who}, {fmt.dateTime(x.at, { dateStyle: "medium" })}</p><p className="mt-1 font-medium">{x.rating} / 5</p><p className="mt-1 max-w-[70ch] whitespace-pre-wrap break-words">{x.body}</p></div><div className="flex items-start gap-3">{s !== "approved" && <Act run={moderate.bind(null, x.id, "approved")}>{t("approve")}</Act>}{s !== "rejected" && <Act className="link min-h-12 px-2 text-muted" run={moderate.bind(null, x.id, "rejected")}>{t("reject")}</Act>}</div></li>)}</ul> : <p className="border-t border-line py-10 text-muted">{t("noData")}</p>}
      <Pager page={page} total={Math.max(n!.n, m!.n)} path="/admin/reviews" query={{ status: s }} />
    </>
  );
}
