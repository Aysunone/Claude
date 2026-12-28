import { and, asc, eq, gt, isNotNull, lte, sql } from "drizzle-orm";
import { db, schema, type Tx } from "@/db/client";

const t = schema.bonusTransactions;
/** Serialises all bonus movements of one customer for the length of the transaction. */
const lockUser = (tx: Tx, userId: string) => tx.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.id, userId)).for("update");

export async function bonusBalance(tx: Tx, userId: string) {
  const [r] = await tx.select({ s: sql<number>`coalesce(sum(${t.amount}),0)::int` }).from(t).where(eq(t.userId, userId));
  return r!.s;
}
type Entry = { userId: string; orderId?: string | null; type: (typeof schema.bonusTypeEnum.enumValues)[number]; amount: number; key: string; note?: string; actorId?: string | null; expiresAt?: Date | null };

/** Adds credit once per key. A debt left by an earlier reversal is settled first. */
export async function credit(tx: Tx, e: Entry) {
  if (e.amount <= 0) return false;
  await lockUser(tx, e.userId);
  const debt = Math.min(0, await bonusBalance(tx, e.userId));
  const rows = await tx.insert(t).values({ ...e, idempotencyKey: e.key, remaining: Math.max(0, e.amount + debt) }).onConflictDoNothing({ target: t.idempotencyKey }).returning({ id: t.id });
  return rows.length > 0;
}
/** Removes credit once per key, taking from the lots that expire first. `force` may leave a negative balance. */
export async function debit(tx: Tx, e: Entry & { force?: boolean }) {
  if (e.amount <= 0) return false;
  await lockUser(tx, e.userId);
  const done = await tx.select({ id: t.id }).from(t).where(eq(t.idempotencyKey, e.key));
  if (done.length) return false;
  if (!e.force && (await bonusBalance(tx, e.userId)) < e.amount) throw new Error("bonus_insufficient");
  let left = e.amount;
  for (const lot of await tx.select().from(t).where(and(eq(t.userId, e.userId), gt(t.remaining, 0))).orderBy(sql`${t.expiresAt} asc nulls last`, asc(t.createdAt))) {
    const take = Math.min(left, lot.remaining);
    await tx.update(t).set({ remaining: lot.remaining - take }).where(eq(t.id, lot.id));
    if (!(left -= take)) break;
  }
  await tx.insert(t).values({ userId: e.userId, orderId: e.orderId, type: e.type, amount: -e.amount, idempotencyKey: e.key, note: e.note, actorId: e.actorId });
  return true;
}
/** Run daily. Writes off credit whose date has passed. */
export async function expireBonuses(now = new Date()) {
  let count = 0;
  for (const lot of await db.select().from(t).where(and(gt(t.remaining, 0), isNotNull(t.expiresAt), lte(t.expiresAt, now)))) {
    await db.transaction(async (tx) => {
      await lockUser(tx, lot.userId);
      const [fresh] = await tx.select().from(t).where(eq(t.id, lot.id));
      if (!fresh?.remaining) return;
      await tx.update(t).set({ remaining: 0 }).where(eq(t.id, lot.id));
      await tx.insert(t).values({ userId: lot.userId, type: "expire", amount: -fresh.remaining, idempotencyKey: `expire:${lot.id}` }).onConflictDoNothing();
      count++;
    });
  }
  return count;
}
