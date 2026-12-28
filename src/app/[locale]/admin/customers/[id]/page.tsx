import { desc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { setBlocked } from "@/actions/admin";
import { Act, RoleSelect } from "@/components/admin";
import { Head, isId, Section, Status, Table } from "@/components/admin-ui";
import { db, schema } from "@/db/client";
import { Link } from "@/i18n/routing";
import { can } from "@/lib/constants";
import { formatMoney } from "@/lib/money";
import { requireStaffPage } from "@/server/auth";
import { orderNumber } from "@/server/orders";
export default async function Customer({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireStaffPage("customers"), { id } = await params; if (!isId(id)) notFound();
  const { users: u, orders: o } = schema, [c] = await db.select({ id: u.id, email: u.email, phone: u.phone, firstName: u.firstName, lastName: u.lastName, role: u.role, blocked: u.blocked, createdAt: u.createdAt }).from(u).where(eq(u.id, id)); if (!c) notFound();
  const [t, tr, l, fmt, orders] = await Promise.all([getTranslations("admin"), getTranslations("role"), getLocale(), getFormatter(), db.select().from(o).where(eq(o.userId, id)).orderBy(desc(o.createdAt)).limit(50)]);
  const edit = can(me.role, "customers_edit") && c.id !== me.id && (c.role === "customer" || me.role === "super_admin");
  return (
    <>
      <Head title={`${c.firstName} ${c.lastName}`} back={{ href: "/admin/customers", label: t("customers") }}>{edit && <Act className={c.blocked ? "btn-line" : "link min-h-12 text-bad"} ask={c.blocked ? undefined : `${t("block")}?`} run={setBlocked.bind(null, id, !c.blocked)}>{c.blocked ? t("unblock") : t("block")}</Act>}</Head>
      <p className="mb-10 text-muted">{c.email}{c.phone && `, ${c.phone}`}<br />{tr(c.role)}, {t("since")}: {fmt.dateTime(c.createdAt, { dateStyle: "medium" })}{c.blocked && <span className="text-bad"> ({t("blocked")})</span>}</p>
      <div className="space-y-14">
        <Section title={t("orders")}><Table empty={!orders.length && t("noData")} head={[t("number"), t("date"), t("status"), t("total")]}>{orders.map((r) => <tr key={r.id}><td><Link className="link" href={`/admin/orders/${r.id}`}>{orderNumber(r)}</Link></td><td>{fmt.dateTime(r.createdAt, { dateStyle: "medium" })}</td><td><Status s={r.status} /></td><td>{formatMoney(r.total, l)}</td></tr>)}</Table></Section>
        {can(me.role, "roles") && c.id !== me.id && <Section title={t("role")}><div className="max-w-sm"><RoleSelect key={c.role} uid={id} role={c.role} /></div></Section>}
      </div>
    </>
  );
}
