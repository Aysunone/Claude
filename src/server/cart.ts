import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { cache } from "react";
import { db, schema } from "@/db/client";
import { cookieOptions, currentUser } from "./auth";
import { hashToken, newToken } from "./security";

const { carts, cartItems, wishlistItems, variants, products, brands } = schema;
export const CART_COOKIE = "anb_cart";
const guestCart = async () => {
  const token = (await cookies()).get(CART_COOKIE)?.value;
  return token ? (await db.select().from(carts).where(eq(carts.tokenHash, hashToken(token))))[0] : undefined;
};
/** Null until the visitor first saves something, so browsing writes nothing. */
export const findCartId = cache(async () => {
  const user = await currentUser();
  if (user) return (await db.select({ id: carts.id }).from(carts).where(eq(carts.userId, user.id)))[0]?.id ?? null;
  return (await guestCart())?.id ?? null;
});
/** Only callable where cookies can be set: server actions and route handlers. */
export async function ensureCartId() {
  const user = await currentUser();
  if (user) return (await db.insert(carts).values({ userId: user.id }).onConflictDoUpdate({ target: carts.userId, set: { updatedAt: new Date() } }).returning({ id: carts.id }))[0]!.id;
  const existing = await guestCart();
  if (existing) return existing.id;
  const token = newToken();
  (await cookies()).set(CART_COOKIE, token, cookieOptions(90));
  return (await db.insert(carts).values({ tokenHash: hashToken(token) }).returning({ id: carts.id }))[0]!.id;
}
/** On sign-in the guest's bag, wishlist and assistant chats move to the account. */
export async function mergeGuestCart(userId: string) {
  const guest = await guestCart();
  if (guest && !guest.userId) await db.transaction(async (tx) => {
    const [own] = await tx.insert(carts).values({ userId }).onConflictDoUpdate({ target: carts.userId, set: { updatedAt: new Date() } }).returning({ id: carts.id });
    await tx.execute(sql`insert into cart_items (cart_id, variant_id, qty) select ${own!.id}, variant_id, qty from cart_items where cart_id = ${guest.id}
      on conflict (cart_id, variant_id) do update set qty = least(10, greatest(cart_items.qty, excluded.qty))`);
    await tx.execute(sql`insert into wishlist_items (cart_id, product_id) select ${own!.id}, product_id from wishlist_items where cart_id = ${guest.id} on conflict do nothing`);
    await tx.update(schema.aiConversations).set({ cartId: own!.id }).where(eq(schema.aiConversations.cartId, guest.id));
    await tx.delete(carts).where(eq(carts.id, guest.id));
  });
  (await cookies()).delete(CART_COOKIE);
}
export type CartLine = { variantId: string; productId: string; slug: string; name: string; brand: string; image: string | null; sizeMl: number; price: number; compareAt: number | null; stock: number; qty: number };
export const getCart = cache(async (): Promise<CartLine[]> => {
  const id = await findCartId();
  if (!id) return [];
  return db.select({ variantId: variants.id, productId: products.id, slug: products.slug, name: products.name, brand: brands.name, image: sql<string | null>`(select url from product_images i where i.product_id = ${products.id} order by position limit 1)`, sizeMl: variants.sizeMl, price: variants.price, compareAt: variants.compareAt, stock: sql<number>`case when ${products.active} and ${brands.active} then ${variants.stock} else 0 end`, qty: cartItems.qty })
    .from(cartItems).innerJoin(variants, eq(variants.id, cartItems.variantId)).innerJoin(products, eq(products.id, variants.productId)).innerJoin(brands, eq(brands.id, products.brandId)).where(eq(cartItems.cartId, id)).orderBy(cartItems.createdAt);
});
export const wishlistIds = cache(async () => {
  const id = await findCartId();
  return id ? (await db.select({ id: wishlistItems.productId }).from(wishlistItems).where(eq(wishlistItems.cartId, id)).orderBy(sql`${wishlistItems.createdAt} desc`)).map((r) => r.id) : [];
});
export async function setCartQty(variantId: string, qty: number, add: boolean): Promise<"ok" | "out_of_stock" | "limited"> {
  const id = await ensureCartId();
  if (!add && qty <= 0) { await db.delete(cartItems).where(and(eq(cartItems.cartId, id), eq(cartItems.variantId, variantId))); return "ok"; }
  const [v] = await db.select({ stock: variants.stock }).from(variants).innerJoin(products, eq(products.id, variants.productId)).where(and(eq(variants.id, variantId), eq(products.active, true)));
  if (!v || v.stock < 1) return "out_of_stock";
  const cap = Math.min(10, v.stock), [have] = await db.select({ qty: cartItems.qty }).from(cartItems).where(and(eq(cartItems.cartId, id), eq(cartItems.variantId, variantId)));
  const want = add ? (have?.qty ?? 0) + qty : qty, final = Math.min(cap, want);
  await db.insert(cartItems).values({ cartId: id, variantId, qty: final }).onConflictDoUpdate({ target: [cartItems.cartId, cartItems.variantId], set: { qty: final } });
  return final < want ? "limited" : "ok";
}
