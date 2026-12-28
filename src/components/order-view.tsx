import { asc, eq } from "drizzle-orm";
import Image from "next/image";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { db, schema } from "@/db/client";
import { Link } from "@/i18n/routing";
import { formatMoney } from "@/lib/money";
import { getSetting } from "@/server/settings";
import type { Order } from "@/server/orders";
/** Order contents, totals and progress. Shared by the customer and admin order pages. */
export async function OrderView({ o, admin }: { o: Order; admin?: boolean }) {
  const [t, c, ts, tp, l, fmt, items, events, delivery] = await Promise.all([getTranslations("order"), getTranslations("cart"), getTranslations("status"), getTranslations("product"), getLocale(), getFormatter(), db.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, o.id)), db.select().from(schema.orderEvents).where(eq(schema.orderEvents.orderId, o.id)).orderBy(asc(schema.orderEvents.createdAt)), getSetting("delivery")]);
  const row = "flex justify-between gap-4 py-1.5 tabular-nums", flow = ["pending", "confirmed", "packed", "shipped", "delivered"] as const, at = flow.indexOf(o.status as "pending");
  return (
    <div className="grid items-start gap-12 lg:grid-cols-[1fr_22rem] lg:gap-16">
      <div className="space-y-12">
        {at >= 0 && <ol className="grid grid-cols-5 gap-1.5" aria-label={t("track")}>{flow.map((s, i) => <li key={s} aria-current={i === at ? "step" : undefined} className={`border-t-3 pt-2.5 text-xs leading-tight sm:text-sm ${i <= at ? "border-gold" : "border-line text-muted"}`}>{ts(s)}</li>)}</ol>}
        <section><h2 className="mb-4 text-2xl">{t("items")}</h2><ul className="border-t border-line">{items.map((x) => <li key={x.id} className="flex items-center gap-5 border-b border-line py-4"><span className="relative h-20 w-16 shrink-0 overflow-hidden bg-line">{x.imageUrl && <Image src={x.imageUrl} alt="" fill sizes="64px" className="object-cover" />}</span><span className="flex-1"><span className="block text-sm text-muted">{x.brand}</span><Link href={`/perfumes/${x.slug}`} className="font-display text-xl hover:text-wine">{x.name}</Link><span className="block text-sm text-muted">{tp("ml", { n: x.sizeMl })} × {x.qty}</span></span><span className="tabular-nums">{formatMoney(x.unitPrice * x.qty, l)}</span></li>)}</ul></section>
        <section><h2 className="mb-4 text-2xl">{t("track")}</h2><ol className="space-y-3">{events.map((e) => <li key={e.id} className="grid grid-cols-[10rem_1fr] gap-4"><time dateTime={e.createdAt.toISOString()} className="text-muted">{fmt.dateTime(e.createdAt, { dateStyle: "medium", timeStyle: "short" })}</time><span>{ts.has(e.status as "paid") ? ts(e.status as "paid") : e.status}{admin && e.note && <span className="block text-sm text-muted">{e.note}</span>}</span></li>)}</ol></section>
      </div>
      <aside className="border border-line bg-surface p-7"><dl><div className={row}><dt>{c("subtotal")}</dt><dd>{formatMoney(o.subtotal, l)}</dd></div>{o.discount > 0 && <div className={row}><dt>{c("discount")}</dt><dd>−{formatMoney(o.discount, l)}</dd></div>}{o.bonusUsed > 0 && <div className={row}><dt>{c("bonus")}</dt><dd>−{formatMoney(o.bonusUsed, l)}</dd></div>}<div className={row}><dt>{c("delivery")}</dt><dd>{o.deliveryFee ? formatMoney(o.deliveryFee, l) : c("free")}</dd></div><div className={`${row} mt-2 border-t border-line pt-4 font-display text-2xl`}><dt>{c("total")}</dt><dd>{formatMoney(o.total, l)}</dd></div></dl>
        <address className="mt-6 space-y-1 border-t border-line pt-5 not-italic text-muted"><p className="text-ink">{o.firstName} {o.lastName}</p><p>{delivery.methods.find((m) => m.id === o.deliveryMethod)?.name[l] ?? o.deliveryMethod}</p>{o.address && <p>{o.city}, {o.address}</p>}<p>{o.phone}</p><p className="break-words">{o.email}</p>{o.note && <p>{o.note}</p>}</address></aside>
    </div>
  );
}
