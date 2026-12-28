"use server";
import { and, eq, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { getLocale } from "next-intl/server";
import { z } from "zod";
import { db, schema } from "@/db/client";
import type { ActionResult } from "@/lib/constants";
import { formatMoney } from "@/lib/money";
import { currentUser } from "@/server/auth";
import { ensureCartId, findCartId, setCartQty } from "@/server/cart";
import { sendMail } from "@/server/mail";
import { cancelOrder, OrderError, orderNumber, placeOrder } from "@/server/orders";
import { availablePayments, startPayment } from "@/server/payments";
import { clientIp, hashToken, rateLimit } from "@/server/security";
import { getSetting } from "@/server/settings";
import { email, handle, phone, req, text } from "./util";

export async function cartAction(variantId: string, qty: number, add: boolean): Promise<ActionResult<{ limited: boolean }>> {
  return handle(z.object({ variantId: z.uuid(), qty: z.number().int().min(0).max(10), add: z.boolean() }), { variantId, qty, add }, async (d) => {
    const r = await setCartQty(d.variantId, d.qty, d.add); refresh();
    return r === "out_of_stock" ? { ok: false as const, error: "out_of_stock" } : { limited: r === "limited" };
  });
}
export async function wishAction(productId: string): Promise<ActionResult<{ saved: boolean }>> {
  return handle(z.uuid(), productId as unknown as object, async (id) => {
    const cartId = await ensureCartId(), t = schema.wishlistItems;
    const gone = await db.delete(t).where(and(eq(t.cartId, cartId), eq(t.productId, id))).returning({ id: t.productId });
    if (!gone.length) await db.insert(t).values({ cartId, productId: id }).onConflictDoNothing();
    refresh(); return { saved: !gone.length };
  });
}
const checkout = z.object({
  key: z.uuid(), deliveryMethod: z.string().max(20), paymentMethod: z.enum(["cod", "epoint"]), bonus: z.coerce.number().int().min(0).max(10_000_000).default(0), expectedTotal: z.coerce.number().int(),
  firstName: req(60), lastName: req(60), email, phone, city: text(80).default(""), address: text(200).default(""), note: text(400).default(""),
});
export async function placeOrderAction(_: unknown, form: FormData): Promise<ActionResult<{ redirect: string }>> {
  return handle(checkout, form, async (d) => {
    if (!(await rateLimit("order", await clientIp(), 20, 3600))) return { ok: false as const, error: "rate_limited" };
    const [user, cartId, locale, delivery, loyalty, pay] = await Promise.all([currentUser(), findCartId(), getLocale(), getSetting("delivery"), getSetting("loyalty"), availablePayments()]);
    if (!pay[d.paymentMethod]) return { ok: false as const, error: "payment_unavailable" };
    if (!cartId) return { ok: false as const, error: "cart_empty" };
    let placed;
    try { placed = await placeOrder({ ...d, cartId, userId: user?.id ?? null, locale }, { delivery, loyalty }); }
    catch (e) { if (e instanceof OrderError) { refresh(); return { ok: false as const, error: e.code, fields: e.code === "address_required" ? { city: "required", address: "required" } : undefined }; } throw e; }
    const { order, created } = placed, page = `/order/${order.id}?key=${d.key}`;
    if (created) {
      const n = orderNumber(order), sum = formatMoney(order.total, locale), url = `${process.env.SITE_URL}${locale === "az" ? "" : `/${locale}`}${page}`;
      const m = { az: [`Sifariş ${n} qəbul olundu`, `Yekun: ${sum}\nSifarişin vəziyyəti: ${url}`], ru: [`Заказ ${n} принят`, `Итого: ${sum}\nСтатус заказа: ${url}`], en: [`Order ${n} received`, `Total: ${sum}\nTrack your order: ${url}`] }[locale] as [string, string];
      await sendMail(order.email, m[0], m[1]);
    }
    if (order.paymentMethod !== "cod" && order.paymentStatus === "pending") try { return { redirect: await startPayment(order, d.key) }; } catch (e) { console.error("Payment start failed:", (e as Error).message); }
    refresh(); return { redirect: page };
  });
}
export async function retryPaymentAction(orderId: string, key: string): Promise<ActionResult<{ redirect: string }>> {
  return handle(z.object({ orderId: z.uuid(), key: z.string().max(80) }), { orderId, key }, async (d) => {
    const [o] = await db.select().from(schema.orders).where(eq(schema.orders.id, d.orderId)), user = await currentUser();
    if (!o || !(o.accessHash === hashToken(d.key) || (user && o.userId === user.id)) || o.status !== "pending" || !["pending", "failed"].includes(o.paymentStatus)) return { ok: false as const, error: "generic" };
    if (!(await rateLimit("pay", o.id, 10, 3600))) return { ok: false as const, error: "rate_limited" };
    if (!(await availablePayments()).epoint) return { ok: false as const, error: "payment_unavailable" };
    try { return { redirect: await startPayment(o, d.key) }; } catch { return { ok: false as const, error: "payment_unavailable" }; }
  });
}
export async function cancelOrderAction(orderId: string): Promise<ActionResult> {
  return handle(z.uuid(), orderId as unknown as object, async (id) => {
    const user = await currentUser(); if (!user) return { ok: false as const, error: "generic" };
    try { await cancelOrder(id, user.id, { ownerId: user.id }); refresh(); } catch (e) { if (e instanceof OrderError) return { ok: false as const, error: "cannot_cancel" }; throw e; }
  });
}
export async function reviewAction(_: unknown, form: FormData): Promise<ActionResult> {
  return handle(z.object({ productId: z.uuid(), rating: z.coerce.number().int().min(1).max(5), body: req(1500) }), form, async (d) => {
    const user = await currentUser();
    if (!user || !(await hasReceived(user.id, d.productId))) return { ok: false as const, error: "review_not_allowed" };
    await db.transaction(async (tx) => {
      // An edited review goes back to moderation, so its old score must leave the average.
      const [old] = await tx.select().from(schema.reviews).where(and(eq(schema.reviews.productId, d.productId), eq(schema.reviews.userId, user.id))).for("update");
      if (old?.status === "approved") await tx.update(schema.products).set({ ratingSum: sql`rating_sum - ${old.rating}`, ratingCount: sql`rating_count - 1` }).where(eq(schema.products.id, d.productId));
      await tx.insert(schema.reviews).values({ ...d, userId: user.id }).onConflictDoUpdate({ target: [schema.reviews.productId, schema.reviews.userId], set: { rating: d.rating, body: d.body, status: "pending", createdAt: new Date() } });
    });
  });
}
export async function shopReviewAction(_: unknown, form: FormData): Promise<ActionResult> {
  return handle(z.object({ rating: z.coerce.number().int().min(0).max(5).default(0), name: req(60), perfume: text(120).default(""), body: req(1000), website: z.string().default("") }), form, async ({ website, ...d }) => {
    if (website) return; // Hidden field: only bots fill it in.
    if (!d.rating) return { ok: false as const, error: "rating_required" };
    if (!(await rateLimit("shop-review", await clientIp(), 5, 3600))) return { ok: false as const, error: "rate_limited" };
    await db.insert(schema.shopReviews).values(d);
  });
}
async function hasReceived(userId: string, productId: string) {
  return (await db.select({ id: schema.orders.id }).from(schema.orders).innerJoin(schema.orderItems, eq(schema.orderItems.orderId, schema.orders.id)).where(and(eq(schema.orders.userId, userId), eq(schema.orders.status, "delivered"), eq(schema.orderItems.productId, productId))).limit(1)).length > 0;
}
export async function subscribeAction(_: unknown, form: FormData): Promise<ActionResult> {
  return handle(z.object({ email }), form, async (d) => {
    if (!(await rateLimit("news", await clientIp(), 10, 3600))) return { ok: false as const, error: "rate_limited" };
    await db.insert(schema.newsletter).values({ email: d.email, locale: await getLocale() }).onConflictDoNothing();
  });
}
export async function contactAction(_: unknown, form: FormData): Promise<ActionResult> {
  return handle(z.object({ name: req(80), email, phone: text(40).default(""), body: req(3000) }), form, async (d) => {
    if (!(await rateLimit("contact", await clientIp(), 5, 3600))) return { ok: false as const, error: "rate_limited" };
    await db.insert(schema.contactMessages).values(d);
  });
}
