import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { z } from "zod";
import { CancelOrder, PayAgain } from "@/components/order-buttons";
import { OrderView } from "@/components/order-view";
import { db, schema } from "@/db/client";
import { formatMoney } from "@/lib/money";
import { currentUser } from "@/server/auth";
import { canCancel, orderNumber } from "@/server/orders";
import { availablePayments } from "@/server/payments";
import { hashToken } from "@/server/security";
export const metadata: Metadata = { robots: { index: false }, referrer: "no-referrer" };
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ key?: string }> }) {
  const [{ id }, { key }, user, t, l, fmt] = await Promise.all([params, searchParams, currentUser(), getTranslations("order"), getLocale(), getFormatter()]);
  const [o] = z.uuid().safeParse(id).success ? await db.select().from(schema.orders).where(eq(schema.orders.id, id)) : [];
  const owner = !!o?.userId && o.userId === user?.id, byKey = !!o && typeof key === "string" && o.accessHash === hashToken(key);
  if (!o || !(owner || byKey)) notFound();
  const fresh = byKey && o.status === "pending" && Date.now() - o.createdAt.getTime() < 36e5, online = o.paymentMethod !== "cod", open = online && o.status === "pending" && ["pending", "failed"].includes(o.paymentStatus), pay = open && (await availablePayments()).epoint;
  return <div className="wrap pb-24 pt-14"><h1 className="text-4xl md:text-6xl">{fresh ? t("thanks", { name: o.firstName }) : t("title", { number: orderNumber(o) })}</h1>
    <p className="mt-4 text-lg text-muted">{fresh ? t("received", { number: orderNumber(o) }) : t("placedOn", { date: fmt.dateTime(o.createdAt, { dateStyle: "long" }) })}</p>
    <div className="mb-12 mt-3 space-y-1.5"><p role="status">{o.status === "cancelled" || o.status === "refunded" ? "" : o.paymentStatus === "paid" ? t("paid") : o.paymentStatus === "failed" ? t("paymentFailed") : online ? t("waitingPayment") : t("codNote")}</p>{owner && o.bonusEarn > 0 && !["delivered", "cancelled", "refunded"].includes(o.status) && <p className="text-gold">{t("bonusPending", { bonus: formatMoney(o.bonusEarn, l) })}</p>}{!owner && fresh && <p className="text-muted">{t("saveLink")}</p>}
      {(pay || (owner && canCancel(o))) && <div className="flex flex-wrap gap-3 pt-4">{pay && <PayAgain id={o.id} k={key ?? ""} />}{owner && canCancel(o) && <CancelOrder id={o.id} />}</div>}</div>
    <OrderView o={o} /></div>;
}
