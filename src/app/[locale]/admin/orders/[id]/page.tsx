import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { orderCancel, orderPaid, orderRefund, orderStep } from "@/actions/admin";
import { Act } from "@/components/admin";
import { Head, isId, Section, Status } from "@/components/admin-ui";
import { OrderView } from "@/components/order-view";
import { Check, Field, Form } from "@/components/ui";
import { db, schema } from "@/db/client";
import { Link } from "@/i18n/routing";
import { can, NEXT_STATUS } from "@/lib/constants";
import { formatMoney } from "@/lib/money";
import { requireStaffPage } from "@/server/auth";
import { canCancel, orderNumber } from "@/server/orders";
export default async function AdminOrder({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireStaffPage("orders"), { id } = await params; if (!isId(id)) notFound();
  const [o] = await db.select().from(schema.orders).where(eq(schema.orders.id, id)); if (!o) notFound();
  const [t, ts, tp, l, fmt, refunds] = await Promise.all([getTranslations("admin"), getTranslations("status"), getTranslations("pay"), getLocale(), getFormatter(), db.select().from(schema.refunds).where(eq(schema.refunds.orderId, id))]);
  const paid = o.paymentStatus === "paid", open = !["cancelled", "refunded"].includes(o.status), cod = o.paymentMethod === "cod";
  return (
    <>
      <Head title={orderNumber(o)} back={{ href: "/admin/orders", label: t("orders") }}>
        {(cod || paid) && NEXT_STATUS[o.status].map((s) => <Act key={s} className="btn" run={orderStep.bind(null, id, s)}>{t("moveTo", { s: ts(s) })}</Act>)}
        {cod && o.paymentStatus === "unpaid" && open && <Act run={orderPaid.bind(null, id)}>{t("markPaid")}</Act>}
        {canCancel(o, true) && <Act className="link min-h-12 px-2 text-bad" ask={`${t("cancelOrder")}?`} run={orderCancel.bind(null, id)}>{t("cancelOrder")}</Act>}
      </Head>
      <p className="mb-10 flex flex-wrap items-center gap-x-5 gap-y-2"><Status s={o.status} /><span>{t("payment")}: {tp(o.paymentStatus)} ({cod ? t("codOn") : t("epointOn")})</span>{o.userId ? <Link className="link" href={`/admin/customers/${o.userId}`}>{o.firstName} {o.lastName}</Link> : <span className="text-muted">{t("guest")}</span>}</p>
      {!cod && !paid && open && <p role="note" className="mb-10 border border-gold p-4">{t("waitingGateway")}</p>}
      <OrderView o={o} admin />
      <div className="mt-14 space-y-14">
        {refunds.map((r) => <Section key={r.id} title={t("refund")}><p>{formatMoney(r.amount, l)}, {fmt.dateTime(r.createdAt, { dateStyle: "medium" })}</p><p className="text-muted">{r.reason}. {t("reference")}: {r.reference}</p></Section>)}
        {paid && can(me.role, "refunds") && <Section title={`${t("refund")}: ${formatMoney(o.total, l)}`} hint={t("refundBody")}><Form action={orderRefund} submit={t("recordRefund")} button="btn" className="max-w-xl space-y-5"><input type="hidden" name="id" value={id} /><Field name="reason" label={t("reason")} /><Field name="reference" label={t("reference")} /><Check name="restock" defaultChecked label={t("restock")} /></Form></Section>}
      </div>
    </>
  );
}
