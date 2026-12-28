"use server";
import { and, eq, notInArray, sql } from "drizzle-orm";
import { refresh, revalidateTag } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db/client";
import type { I18n } from "@/db/schema";
import { ACCORDS, BLOCKED_BRANDS, CONCENTRATIONS, DAYPARTS, FAMILIES, GENDERS, OCCASIONS, ORDER_STATUSES, ROLES, SEASONS, type ActionResult, type Permission } from "@/lib/constants";
import { toQepik } from "@/lib/money";
import { fold, slugify } from "@/lib/text";
import { audit, requireStaff } from "@/server/auth";
import { buildSearchText } from "@/server/catalog";
import { sendMail } from "@/server/mail";
import { advanceOrder, cancelOrder, markCashReceived, OrderError, orderNumber, refundOrder } from "@/server/orders";
import { getSetting, saveSetting, settingSchemas, type Settings } from "@/server/settings";
import { storeImage } from "@/server/storage";
import { handle, req, text } from "./util";

type Out = ActionResult<{ redirect?: string }>;
type Fail = { ok: false; error: string; fields?: Record<string, string> };
const fail = (error: string, fields?: Record<string, string>): Fail => ({ ok: false, error, fields });
/** Every admin action goes through here: permission first, then validation, then the work. */
async function staff<S extends z.ZodType>(p: Permission, s: S, data: unknown, fn: (d: z.output<S>, me: Awaited<ReturnType<typeof requireStaff>>) => Promise<{ redirect?: string } | Fail | void>): Promise<Out> {
  let me; try { me = await requireStaff(p); } catch { return fail("forbidden"); }
  return handle(s, data as object, async (d) => {
    try { const r = await fn(d, me); refresh(); return r; }
    catch (e) {
      if (e instanceof OrderError) return fail(e.code);
      if (e instanceof Error && ["bonus_insufficient", "file_type", "file_size", "storage"].includes(e.message)) return fail(e.message);
      const code = (e as { cause?: { code?: string } }).cause?.code; if (code === "23505") return fail("slug_taken"); if (code === "23503" || code === "23001") return fail("brand_in_use");
      throw e;
    }
  }) as Promise<Out>;
}
const fresh = (...tags: string[]) => tags.forEach((t) => revalidateTag(t, { expire: 0 }));
const i18nReq = z.object({ az: req(4000), ru: req(4000), en: req(4000) }), i18nOpt = z.object({ az: text(4000), ru: text(4000), en: text(4000) }), id = z.uuid(), slug = z.string().regex(/^[a-z0-9-]{1,90}$/, "required");
/** Reads `name.az`, `name.ru`, `name.en`. */
const tri = (f: FormData, k: string): I18n => ({ az: String(f.get(`${k}.az`) ?? ""), ru: String(f.get(`${k}.ru`) ?? ""), en: String(f.get(`${k}.en`) ?? "") });
const str = (f: FormData, k: string) => String(f.get(k) ?? ""), num = (f: FormData, k: string) => Number(str(f, k).replace(",", ".") || 0), on = (f: FormData, k: string) => f.get(k) === "on";
const file = (f: FormData, k: string) => { const x = f.get(k); return x instanceof File && x.size ? x : null; };

/* ----------------------------------------------------------- products */
const many = <T extends readonly [string, ...string[]]>(v: T) => z.array(z.enum(v));
const productSchema = z.object({
  id: id.nullable(), name: req(120), slug, brandId: id, aliases: text(300), description: i18nReq, gender: z.enum(GENDERS), family: z.enum(FAMILIES), concentration: z.enum(CONCENTRATIONS), accords: many(ACCORDS), seasons: many(SEASONS), dayparts: many(DAYPARTS), occasions: many(OCCASIONS),
  longevity: z.number().int().min(1).max(5), projection: z.number().int().min(1).max(5), topNotes: z.array(z.string()), heartNotes: z.array(z.string()), baseNotes: z.array(z.string()), isDemo: z.boolean(), featured: z.boolean(), active: z.boolean(),
  variants: z.array(z.object({ id: id.nullable(), sizeMl: z.number().int().min(1).max(2000), price: z.number().int().positive(), compareAt: z.number().int().positive().nullable(), stock: z.number().int().min(0).max(100000), stockWas: z.number().int().min(0) }).refine((v) => !v.compareAt || v.compareAt > v.price, "required")).min(1, "required"),
});
export async function saveProduct(_: unknown, f: FormData): Promise<Out> {
  let rows: { id?: string; sizeMl: string; price: string; compareAt: string; stock: string; stockWas?: number }[] = []; try { rows = JSON.parse(str(f, "variants")); } catch { /* rejected below */ }
  const azn = (v: string) => toQepik(Number(String(v).replace(",", "."))), all = (k: string) => f.getAll(k).map(String);
  return staff("catalog", productSchema, {
    id: str(f, "id") || null, name: str(f, "name"), slug: slugify(str(f, "slug") || `${str(f, "brandName")} ${str(f, "name")}`), brandId: str(f, "brandId"), aliases: str(f, "aliases"), description: tri(f, "description"), gender: str(f, "gender"), family: str(f, "family"), concentration: str(f, "concentration"),
    accords: all("accords"), seasons: all("seasons"), dayparts: all("dayparts"), occasions: all("occasions"), longevity: num(f, "longevity"), projection: num(f, "projection"), topNotes: all("topNotes"), heartNotes: all("heartNotes"), baseNotes: all("baseNotes"), isDemo: on(f, "isDemo"), featured: on(f, "featured"), active: on(f, "active"),
    variants: rows.map((v) => ({ id: v.id ?? null, sizeMl: Number(v.sizeMl), price: azn(v.price), compareAt: v.compareAt ? azn(v.compareAt) : null, stock: Number(v.stock || 0), stockWas: v.stockWas ?? 0 })),
  }, async ({ id: pid, variants, ...d }, me) => {
    const productId = await db.transaction(async (tx) => {
      const [p] = pid ? await tx.update(schema.products).set({ ...d, updatedAt: new Date() }).where(eq(schema.products.id, pid)).returning({ id: schema.products.id }) : await tx.insert(schema.products).values(d).returning({ id: schema.products.id });
      if (!p) throw new OrderError("not_found");
      const v = schema.variants, keep = variants.flatMap((x) => (x.id ? [x.id] : []));
      await tx.delete(v).where(and(eq(v.productId, p.id), keep.length ? notInArray(v.id, keep) : undefined));
      for (const x of variants) {
        const base = { sizeMl: x.sizeMl, price: x.price, compareAt: x.compareAt };
        // Stock is applied as a difference, so a sale made while this form was open is not undone.
        if (x.id) await tx.update(v).set({ ...base, stock: sql`greatest(0, ${v.stock} + ${x.stock - x.stockWas})` }).where(and(eq(v.id, x.id), eq(v.productId, p.id)));
        else await tx.insert(v).values({ ...base, stock: x.stock, productId: p.id, sku: `${d.slug}-${x.sizeMl}`.toUpperCase() });
      }
      await buildSearchText(tx, p.id); return p.id;
    });
    await audit(me.id, pid ? "update" : "create", "product", productId, { name: d.name, variants }); fresh("catalog");
    if (!pid) return { redirect: `/admin/products/${productId}` };
  });
}
export async function deleteProduct(pid: string): Promise<Out> { return staff("catalog", id, pid, async (x, me) => { const [p] = await db.delete(schema.products).where(eq(schema.products.id, x)).returning({ name: schema.products.name }); await audit(me.id, "delete", "product", x, p); fresh("catalog"); return { redirect: "/admin/products" }; }); }
export async function uploadImages(_: unknown, f: FormData): Promise<Out> {
  return staff("catalog", id, str(f, "id"), async (pid, me) => {
    const files = f.getAll("files").filter((x): x is File => x instanceof File && x.size > 0).slice(0, 8), t = schema.productImages;
    if (!files.length) return fail("file_type");
    const [m] = await db.select({ n: sql<number>`coalesce(max(${t.position}), -1)::int` }).from(t).where(eq(t.productId, pid)); let n = m!.n;
    for (const x of files) await db.insert(t).values({ productId: pid, url: await storeImage(x), position: ++n });
    await audit(me.id, "upload_images", "product", pid, { count: files.length }); fresh("catalog");
  });
}
export async function imageOp(imageId: string, op: "first" | "delete"): Promise<Out> {
  return staff("catalog", z.object({ imageId: id, op: z.enum(["first", "delete"]) }), { imageId, op }, async (d, me) => {
    const t = schema.productImages, [img] = await db.select().from(t).where(eq(t.id, d.imageId)); if (!img) return fail("not_found");
    if (d.op === "delete") await db.delete(t).where(eq(t.id, img.id)); else await db.update(t).set({ position: sql`case when ${t.id} = ${img.id} then 0 else ${t.position} + 1 end` }).where(eq(t.productId, img.productId));
    await audit(me.id, `image_${d.op}`, "product", img.productId); fresh("catalog");
  });
}
export async function saveNote(_: unknown, f: FormData): Promise<Out> { const name = tri(f, "name"); return staff("catalog", z.object({ slug, name: i18nReq, color: z.string().regex(/^#[0-9a-f]{6}$/i) }), { slug: slugify(name.en), name, color: str(f, "color") }, async (d, me) => { await db.insert(schema.notes).values(d); await audit(me.id, "create", "note", d.slug); }); }

/* ------------------------------------------------ brands, collections */
export async function saveBrand(_: unknown, f: FormData): Promise<Out> {
  return staff("catalog", z.object({ id: id.nullable(), name: req(80), slug, aliases: text(300), country: i18nReq, description: i18nReq, featured: z.boolean(), active: z.boolean() }), { id: str(f, "id") || null, name: str(f, "name"), slug: slugify(str(f, "slug") || str(f, "name")), aliases: str(f, "aliases"), country: tri(f, "country"), description: tri(f, "description"), featured: on(f, "featured"), active: on(f, "active") }, async ({ id: bid, ...d }, me) => {
    if (BLOCKED_BRANDS.some((b) => fold(`${d.name} ${d.slug} ${d.aliases}`).split(" ").includes(b))) return fail("brand_blocked");
    const img = file(f, "image"), v = { ...d, ...(img ? { imageUrl: await storeImage(img) } : {}) }, b = schema.brands;
    const [r] = bid ? await db.update(b).set(v).where(eq(b.id, bid)).returning({ id: b.id }) : await db.insert(b).values(v).returning({ id: b.id });
    if (!r) return fail("not_found");
    for (const p of await db.select({ id: schema.products.id }).from(schema.products).where(eq(schema.products.brandId, r.id))) await buildSearchText(db, p.id);
    await audit(me.id, bid ? "update" : "create", "brand", r.id, { name: d.name }); fresh("catalog");
    if (!bid) return { redirect: `/admin/brands/${r.id}` };
  });
}
export async function deleteBrand(bid: string): Promise<Out> { return staff("catalog", id, bid, async (x, me) => { const [b] = await db.delete(schema.brands).where(eq(schema.brands.id, x)).returning({ name: schema.brands.name }); await audit(me.id, "delete", "brand", x, b); fresh("catalog"); return { redirect: "/admin/brands" }; }); }
export async function saveCollection(_: unknown, f: FormData): Promise<Out> {
  const title = tri(f, "title");
  return staff("catalog", z.object({ id: id.nullable(), slug, title: i18nReq, description: i18nReq, position: z.number().int(), active: z.boolean(), products: z.array(id) }), { id: str(f, "id") || null, slug: slugify(str(f, "slug") || title.en), title, description: tri(f, "description"), position: num(f, "position"), active: on(f, "active"), products: f.getAll("products").map(String) }, async ({ id: cid, products, ...d }, me) => {
    const img = file(f, "image"), v = { ...d, ...(img ? { imageUrl: await storeImage(img) } : {}) }, c = schema.collections;
    const rid = await db.transaction(async (tx) => { const [r] = cid ? await tx.update(c).set(v).where(eq(c.id, cid)).returning({ id: c.id }) : await tx.insert(c).values(v).returning({ id: c.id }); if (!r) throw new OrderError("not_found"); await tx.delete(schema.collectionProducts).where(eq(schema.collectionProducts.collectionId, r.id)); if (products.length) await tx.insert(schema.collectionProducts).values(products.map((productId) => ({ collectionId: r.id, productId }))); return r.id; });
    await audit(me.id, cid ? "update" : "create", "collection", rid, { slug: d.slug }); fresh("catalog"); if (!cid) return { redirect: `/admin/collections/${rid}` };
  });
}
export async function deleteCollection(cid: string): Promise<Out> { return staff("catalog", id, cid, async (x, me) => { await db.delete(schema.collections).where(eq(schema.collections.id, x)); await audit(me.id, "delete", "collection", x); fresh("catalog"); return { redirect: "/admin/collections" }; }); }

/* -------------------------------------------------------------- orders */
async function notify(orderId: string) {
  const [o] = await db.select().from(schema.orders).where(eq(schema.orders.id, orderId)); if (!o) return;
  if (o.userId) { const [u] = await db.select({ n: schema.users.notifyOrders }).from(schema.users).where(eq(schema.users.id, o.userId)); if (!u?.n) return; }
  const { store } = await import("@/i18n/store"), i = { az: 0, ru: 1, en: 2 }[o.locale as "az"] ?? 0;
  void sendMail(o.email, `${orderNumber(o)}: ${store.status[o.status][i]}`, `${store.order.title[i]!.replace("{number}", orderNumber(o))}\n${store.status[o.status][i]}`);
}
export async function orderStep(oid: string, to: string): Promise<Out> { return staff("orders", z.object({ oid: id, to: z.enum(ORDER_STATUSES) }), { oid, to }, async (d, me) => { await advanceOrder(d.oid, d.to, me.id, await getSetting("loyalty")); await audit(me.id, `status_${d.to}`, "order", d.oid); fresh("catalog"); await notify(d.oid); }); }
export async function orderPaid(oid: string): Promise<Out> { return staff("orders", id, oid, async (x, me) => { await markCashReceived(x, me.id, await getSetting("loyalty")); await audit(me.id, "cash_received", "order", x); }); }
export async function orderCancel(oid: string): Promise<Out> { return staff("orders", id, oid, async (x, me) => { await cancelOrder(x, me.id, { staff: true }); await audit(me.id, "cancel", "order", x); fresh("catalog"); await notify(x); }); }
export async function orderRefund(_: unknown, f: FormData): Promise<Out> { return staff("refunds", z.object({ id, reason: req(300), reference: req(120), restock: z.boolean() }), { id: str(f, "id"), reason: str(f, "reason"), reference: str(f, "reference"), restock: on(f, "restock") }, async ({ id: oid, ...d }, me) => { await refundOrder(oid, me.id, d); await audit(me.id, "refund", "order", oid, d); fresh("catalog"); await notify(oid); }); }

/* ----------------------------------------------------------- customers */
export async function setRole(uid: string, role: string): Promise<Out> { return staff("roles", z.object({ uid: id, role: z.enum(ROLES) }), { uid, role }, async (d, me) => { if (d.uid === me.id) return fail("self"); await db.update(schema.users).set({ role: d.role }).where(eq(schema.users.id, d.uid)); await db.delete(schema.sessions).where(eq(schema.sessions.userId, d.uid)); await audit(me.id, "role", "user", d.uid, { role: d.role }); }); }
export async function setBlocked(uid: string, blocked: boolean): Promise<Out> {
  return staff("customers_edit", z.object({ uid: id, blocked: z.boolean() }), { uid, blocked }, async (d, me) => {
    if (d.uid === me.id) return fail("self");
    const [u] = await db.select({ role: schema.users.role }).from(schema.users).where(eq(schema.users.id, d.uid)); if (!u) return fail("not_found");
    // Only a super admin may lock out other staff.
    if (u.role !== "customer" && me.role !== "super_admin") return fail("forbidden");
    await db.update(schema.users).set({ blocked: d.blocked }).where(eq(schema.users.id, d.uid)); if (d.blocked) await db.delete(schema.sessions).where(eq(schema.sessions.userId, d.uid)); await audit(me.id, d.blocked ? "block" : "unblock", "user", d.uid);
  });
}
export async function moderate(rid: string, status: "approved" | "rejected"): Promise<Out> {
  return staff("catalog", z.object({ rid: id, status: z.enum(["approved", "rejected"]) }), { rid, status }, async (d, me) => {
    await db.transaction(async (tx) => {
      const [r] = await tx.select().from(schema.reviews).where(eq(schema.reviews.id, d.rid)).for("update"); if (!r || r.status === d.status) return;
      const sign = (d.status === "approved" ? 1 : 0) - (r.status === "approved" ? 1 : 0);
      if (sign) await tx.update(schema.products).set({ ratingSum: sql`rating_sum + ${sign * r.rating}`, ratingCount: sql`rating_count + ${sign}` }).where(eq(schema.products.id, r.productId));
      await tx.update(schema.reviews).set({ status: d.status }).where(eq(schema.reviews.id, r.id));
    });
    await audit(me.id, `review_${d.status}`, "review", d.rid); fresh("reviews", "catalog");
  });
}
export async function moderateShop(rid: string, status: "approved" | "rejected"): Promise<Out> {
  return staff("catalog", z.object({ rid: id, status: z.enum(["approved", "rejected"]) }), { rid, status }, async (d, me) => { await db.update(schema.shopReviews).set({ status: d.status }).where(eq(schema.shopReviews.id, d.rid)); await audit(me.id, `review_${d.status}`, "shop_review", d.rid); fresh("reviews"); });
}
export async function setHandled(mid: string, handled: boolean): Promise<Out> { return staff("messages", z.object({ mid: id, handled: z.boolean() }), { mid, handled }, async (d) => { await db.update(schema.contactMessages).set({ handled: d.handled }).where(eq(schema.contactMessages.id, d.mid)); }); }

/* ---------------------------------------------------- site and AI */
export async function saveBanner(_: unknown, f: FormData): Promise<Out> {
  return staff("site", z.object({ id: id.nullable(), placement: z.enum(["hero", "promo"]), title: i18nReq, body: i18nOpt, cta: i18nOpt, href: z.string().regex(/^\/(?!\/)[\w\-/?=&%.]*$/, "required"), position: z.number().int(), active: z.boolean() }), { id: str(f, "id") || null, placement: str(f, "placement"), title: tri(f, "title"), body: tri(f, "body"), cta: tri(f, "cta"), href: str(f, "href"), position: num(f, "position"), active: on(f, "active") }, async ({ id: bid, ...d }, me) => {
    const img = file(f, "image"), v = { ...d, ...(img ? { imageUrl: await storeImage(img) } : {}) }, b = schema.banners;
    if (bid) await db.update(b).set(v).where(eq(b.id, bid)); else await db.insert(b).values(v); await audit(me.id, bid ? "update" : "create", "banner", bid, { title: d.title.en }); fresh("banners"); return { redirect: "/admin/banners" };
  });
}
export async function deleteBanner(bid: string): Promise<Out> { return staff("site", id, bid, async (x, me) => { await db.delete(schema.banners).where(eq(schema.banners.id, x)); await audit(me.id, "delete", "banner", x); fresh("banners"); return { redirect: "/admin/banners" }; }); }
const save = <K extends keyof Settings>(p: Permission, key: K, value: unknown) => staff(p, settingSchemas[key] as unknown as z.ZodType<Settings[K]>, value, async (d, me) => { await saveSetting(key, d); await audit(me.id, "update", "setting", key, d); });
export async function saveDelivery(_: unknown, f: FormData): Promise<Out> { return save("site", "delivery", { methods: f.getAll("mid").map(String).map((m) => ({ id: m, name: tri(f, `${m}.name`), eta: tri(f, `${m}.eta`), fee: toQepik(num(f, `${m}.fee`)), freeFrom: toQepik(num(f, `${m}.freeFrom`)), needsAddress: on(f, `${m}.needsAddress`), active: on(f, `${m}.active`) })) }); }
export async function savePayments(_: unknown, f: FormData): Promise<Out> { return save("site", "payments", { cod: on(f, "cod"), epoint: on(f, "epoint") }); }
export async function saveContact(_: unknown, f: FormData): Promise<Out> { return save("site", "contact", { phone: str(f, "phone"), whatsapp: str(f, "whatsapp").replace(/\D/g, ""), email: str(f, "email").trim(), address: tri(f, "address"), hours: tri(f, "hours") }); }
export async function saveSocial(_: unknown, f: FormData): Promise<Out> { return save("site", "social", Object.fromEntries(["instagram", "tiktok", "facebook", "telegram"].map((k) => [k, str(f, k).trim()]))); }
export async function saveSeo(_: unknown, f: FormData): Promise<Out> { return save("site", "seo", { title: tri(f, "title"), description: tri(f, "description") }); }
export async function saveAi(_: unknown, f: FormData): Promise<Out> { return save("ai", "ai", { enabled: on(f, "enabled"), provider: str(f, "provider"), model: str(f, "model"), effort: str(f, "effort"), instructions: str(f, "instructions"), preferInStock: on(f, "preferInStock"), perVisitorHour: num(f, "perVisitorHour"), dailyTokens: num(f, "dailyTokens") }); }
