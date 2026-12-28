import { and, eq, inArray, lt, sql } from "drizzle-orm";
import { db, schema, type Tx } from "@/db/client";
import { NEXT_STATUS, type OrderStatus } from "@/lib/constants";
import { bonusBalance, credit, debit } from "./bonus";
import { priceOrder } from "./pricing";
import { hashToken } from "./security";
import type { Settings } from "./settings";

const { orders, orderItems, orderEvents, variants, products, brands, payments, cartItems } = schema;
export type Order = typeof orders.$inferSelect;
export const orderNumber = (o: { seq: number }) => `ANB-${String(o.seq).padStart(6, "0")}`;
export class OrderError extends Error { constructor(public code: string) { super(code); } }
const event = (tx: Tx, orderId: string, status: string, actorId?: string | null, note = "") => tx.insert(orderEvents).values({ orderId, status, actorId, note });

export type PlaceInput = {
  key: string; cartId: string; userId: string | null; locale: string; deliveryMethod: string; paymentMethod: "cod" | "epoint"; bonus: number; expectedTotal: number;
  firstName: string; lastName: string; email: string; phone: string; city: string; address: string; note: string;
};
/** Creates the order from the cart stored on the server. The browser's total is only compared, never used. */
export async function placeOrder(i: PlaceInput, s: Pick<Settings, "delivery" | "loyalty">): Promise<{ order: Order; created: boolean }> {
  return db.transaction(async (tx) => {
    // Same checkout page submitted twice: hand back the first order.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${i.key}, 0))`);
    const [existing] = await tx.select().from(orders).where(eq(orders.idempotencyKey, i.key));
    if (existing) { if (existing.userId !== i.userId) throw new OrderError("cart_empty"); return { order: existing, created: false }; }

    const method = s.delivery.methods.find((m) => m.id === i.deliveryMethod && m.active);
    if (!method) throw new OrderError("delivery_invalid");
    if (method.needsAddress && (!i.city || !i.address)) throw new OrderError("address_required");
    const cart = await tx.select().from(cartItems).where(eq(cartItems.cartId, i.cartId));
    if (!cart.length) throw new OrderError("cart_empty");
    // Fixed lock order prevents deadlocks between two orders sharing products.
    await tx.select({ id: variants.id }).from(variants).where(inArray(variants.id, cart.map((c) => c.variantId))).orderBy(variants.id).for("update");
    const rows = await tx.select({ v: variants, p: products, brand: brands.name, image: sql<string | null>`(select url from product_images i where i.product_id = ${products.id} order by position limit 1)` })
      .from(variants).innerJoin(products, eq(products.id, variants.productId)).innerJoin(brands, eq(brands.id, products.brandId)).where(inArray(variants.id, cart.map((c) => c.variantId)));
    const lines = cart.map((c) => { const r = rows.find((x) => x.v.id === c.variantId); if (!r || !r.p.active || r.v.stock < c.qty) throw new OrderError("out_of_stock"); return { ...r, qty: c.qty }; });

    if (i.userId) await tx.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.id, i.userId)).for("update");
    const balance = i.userId ? await bonusBalance(tx, i.userId) : 0;
    const q = priceOrder(lines.map((l) => ({ price: l.v.price, compareAt: l.v.compareAt, qty: l.qty })), method, s.loyalty, { balance, bonus: i.bonus, isMember: !!i.userId });
    if (q.total !== i.expectedTotal) throw new OrderError("price_changed");

    const [order] = await tx.insert(orders).values({
      userId: i.userId, accessHash: hashToken(i.key), idempotencyKey: i.key, paymentMethod: i.paymentMethod, paymentStatus: i.paymentMethod === "cod" ? "unpaid" : "pending",
      deliveryMethod: i.deliveryMethod, firstName: i.firstName, lastName: i.lastName, email: i.email, phone: i.phone, city: i.city, address: i.address, note: i.note, locale: i.locale,
      subtotal: q.subtotal, discount: q.discount, bonusUsed: q.bonusUsed, deliveryFee: q.deliveryFee, total: q.total, bonusEarn: q.bonusEarn,
    }).returning();
    await tx.insert(orderItems).values(lines.map((l) => ({ orderId: order!.id, productId: l.p.id, variantId: l.v.id, brand: l.brand, name: l.p.name, slug: l.p.slug, imageUrl: l.image, sizeMl: l.v.sizeMl, unitPrice: l.v.price, compareAt: l.v.compareAt, qty: l.qty })));
    for (const l of lines) {
      await tx.update(variants).set({ stock: sql`${variants.stock} - ${l.qty}` }).where(eq(variants.id, l.v.id));
      await tx.update(products).set({ soldCount: sql`${products.soldCount} + ${l.qty}` }).where(eq(products.id, l.p.id));
    }
    if (q.bonusUsed) await debit(tx, { userId: i.userId!, orderId: order!.id, type: "redeem", amount: q.bonusUsed, key: `redeem:${order!.id}` });
    await event(tx, order!.id, "pending", i.userId);
    await tx.delete(cartItems).where(eq(cartItems.cartId, i.cartId));
    return { order: order!, created: true };
  });
}

const lockOrder = async (tx: Tx, id: string) => { const [o] = await tx.select().from(orders).where(eq(orders.id, id)).for("update"); if (!o) throw new OrderError("not_found"); return o; };

/** Bonus is credited once, when an order is both delivered and paid. */
async function settleBonus(tx: Tx, o: Order, loyalty: Settings["loyalty"]) {
  if (o.status !== "delivered" || o.paymentStatus !== "paid" || !o.userId || !o.bonusEarn) return;
  await credit(tx, { userId: o.userId, orderId: o.id, type: "earn", amount: o.bonusEarn, key: `earn:${o.id}`, expiresAt: loyalty.expiryDays ? new Date(Date.now() + loyalty.expiryDays * 864e5) : null });
}
async function unwind(tx: Tx, o: Order, restock: boolean) {
  if (restock) for (const it of await tx.select().from(orderItems).where(eq(orderItems.orderId, o.id))) {
    if (it.variantId) await tx.update(variants).set({ stock: sql`${variants.stock} + ${it.qty}` }).where(eq(variants.id, it.variantId));
    if (it.productId) await tx.update(products).set({ soldCount: sql`greatest(0, ${products.soldCount} - ${it.qty})` }).where(eq(products.id, it.productId));
  }
  if (!o.userId) return;
  if (o.bonusUsed) await credit(tx, { userId: o.userId, orderId: o.id, type: "restore_redeem", amount: o.bonusUsed, key: `restore:${o.id}` });
  const [earned] = await tx.select().from(schema.bonusTransactions).where(eq(schema.bonusTransactions.idempotencyKey, `earn:${o.id}`));
  if (earned) await debit(tx, { userId: o.userId, orderId: o.id, type: "reverse_earn", amount: earned.amount, key: `reverse:${o.id}`, force: true });
}
export async function advanceOrder(id: string, to: OrderStatus, actorId: string, loyalty: Settings["loyalty"], note = "") {
  return db.transaction(async (tx) => {
    const o = await lockOrder(tx, id);
    if (!NEXT_STATUS[o.status].includes(to)) throw new OrderError("bad_transition");
    // Card orders are not sent out before the gateway confirms the money.
    if (o.paymentMethod !== "cod" && o.paymentStatus !== "paid") throw new OrderError("not_paid");
    const [n] = await tx.update(orders).set({ status: to }).where(eq(orders.id, id)).returning();
    await event(tx, id, to, actorId, note); await settleBonus(tx, n!, loyalty);
    return n!;
  });
}
export async function markCashReceived(id: string, actorId: string, loyalty: Settings["loyalty"]) {
  return db.transaction(async (tx) => {
    const o = await lockOrder(tx, id);
    if (o.paymentMethod !== "cod" || o.paymentStatus !== "unpaid" || ["cancelled", "refunded"].includes(o.status)) throw new OrderError("bad_transition");
    const [n] = await tx.update(orders).set({ paymentStatus: "paid" }).where(eq(orders.id, id)).returning();
    await tx.insert(payments).values({ orderId: id, provider: "cash", amount: o.total, status: "paid", providerRef: `cash:${id}` });
    await event(tx, id, "paid", actorId); await settleBonus(tx, n!, loyalty);
    return n!;
  });
}
export const canCancel = (o: Pick<Order, "status" | "paymentStatus">, staff = false) => o.paymentStatus !== "paid" && (staff ? ["pending", "confirmed", "packed", "shipped"] : ["pending", "confirmed"]).includes(o.status);
export async function cancelOrder(id: string, actorId: string | null, opts: { staff?: boolean; ownerId?: string; note?: string } = {}) {
  return db.transaction(async (tx) => {
    const o = await lockOrder(tx, id);
    if (opts.ownerId && o.userId !== opts.ownerId) throw new OrderError("not_found");
    if (!canCancel(o, opts.staff)) throw new OrderError("cannot_cancel");
    await unwind(tx, o, true);
    const [n] = await tx.update(orders).set({ status: "cancelled" }).where(eq(orders.id, id)).returning();
    await event(tx, id, "cancelled", actorId, opts.note); return n!;
  });
}
/** Records a refund that staff have already made at the gateway or in cash. `reference` is the proof. */
export async function refundOrder(id: string, actorId: string, d: { reason: string; reference: string; restock: boolean }) {
  return db.transaction(async (tx) => {
    const o = await lockOrder(tx, id);
    if (o.paymentStatus !== "paid") throw new OrderError("not_paid");
    await unwind(tx, o, d.restock);
    await tx.insert(schema.refunds).values({ orderId: id, amount: o.total, reason: d.reason, reference: d.reference, actorId });
    const [n] = await tx.update(orders).set({ status: "refunded", paymentStatus: "refunded" }).where(eq(orders.id, id)).returning();
    await event(tx, id, "refunded", actorId, d.reason); return n!;
  });
}
/** Applies a gateway result whose signature has already been verified. Safe to call repeatedly. */
export async function applyGatewayResult(r: { paymentId: string; provider: string; ok: boolean; amount: number; ref: string | null; raw: unknown }, loyalty: Settings["loyalty"]) {
  return db.transaction(async (tx) => {
    const [p] = await tx.select().from(payments).where(and(eq(payments.id, r.paymentId), eq(payments.provider, r.provider)));
    if (!p) throw new OrderError("not_found");
    const o = await lockOrder(tx, p.orderId);
    if (o.paymentStatus === "paid" || o.paymentStatus === "refunded") return o;
    if (r.ok && r.amount !== p.amount) throw new OrderError("amount_mismatch");
    await tx.update(payments).set({ status: r.ok ? "paid" : "failed", providerRef: r.ref ?? p.providerRef, raw: r.raw }).where(eq(payments.id, p.id));
    const [n] = await tx.update(orders).set({ paymentStatus: r.ok ? "paid" : "failed" }).where(eq(orders.id, o.id)).returning();
    await event(tx, o.id, r.ok ? "paid" : "payment_failed", null, r.ok && o.status === "cancelled" ? "Paid after cancellation: refund needed" : "");
    await settleBonus(tx, n!, loyalty); return n!;
  });
}
/** Card orders abandoned at the gateway give their stock back after a day. */
export async function releaseUnpaid(hours = 24) {
  const stale = await db.select({ id: orders.id }).from(orders).where(and(eq(orders.status, "pending"), inArray(orders.paymentStatus, ["pending", "failed"]), lt(orders.createdAt, new Date(Date.now() - hours * 36e5))));
  for (const o of stale) await cancelOrder(o.id, null, { note: "Payment not completed" });
  return stale.length;
}
