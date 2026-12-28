import { and, eq, inArray, sql, type SQL } from "drizzle-orm";
import { unstable_cache } from "next/cache";
import { z } from "zod";
import { db, schema, type Tx } from "@/db/client";
import { ACCORDS, CONCENTRATIONS, DAYPARTS, FAMILIES, GENDERS, OCCASIONS, SEASONS, SORTS, type Family } from "@/lib/constants";
import { fold, likeEscape } from "@/lib/text";

const many = <T extends readonly [string, ...string[]]>(v: T) => z.array(z.enum(v)).optional();
export const filterSchema = z.object({
  q: z.string().max(80).optional(), brands: z.array(z.string().max(80)).max(40).optional(), collection: z.string().max(80).optional(),
  gender: many(GENDERS), family: many(FAMILIES), accords: many(ACCORDS), /** Characters the customer does not want. */ notAccords: many(ACCORDS), season: many(SEASONS), daypart: many(DAYPARTS), occasion: many(OCCASIONS), concentration: many(CONCENTRATIONS),
  /** Whole AZN. */
  priceMin: z.number().min(0).max(100000).optional(), priceMax: z.number().min(0).max(100000).optional(),
  longevityMin: z.number().int().min(1).max(5).optional(), ratingMin: z.number().min(1).max(5).optional(),
  inStock: z.boolean().optional(), onSale: z.boolean().optional(), featured: z.boolean().optional(), ids: z.array(z.uuid()).max(100).optional(), slugs: z.array(z.string().max(120)).max(24).optional(), notId: z.uuid().optional(),
});
export type Filters = z.infer<typeof filterSchema>;
export type Sort = (typeof SORTS)[number];
export type Card = {
  id: string; slug: string; name: string; brand: string; brandSlug: string; family: Family; gender: string; concentration: string; accords: string[]; image: string | null;
  variantId: string; sizeMl: number; price: number; compareAt: number | null; stock: number; inStock: boolean; sizes: number; rating: number; ratingCount: number; longevity: number; projection: number; isNew: boolean;
  /** Every size, smallest first. */
  options: { id: string; sizeMl: number; price: number; stock: number }[];
  seasons: string[]; dayparts: string[]; occasions: string[]; topNotes: string[]; heartNotes: string[]; baseNotes: string[];
};
const arr = (v: readonly string[]) => sql`array[${sql.join(v.map((x) => sql`${x}`), sql`, `)}]::text[]`;

function where(f: Filters) {
  const c: SQL[] = [sql`p.active`, sql`b.active`], v: SQL[] = [];
  if (f.priceMin != null) v.push(sql`v.price >= ${Math.round(f.priceMin * 100)}`);
  if (f.priceMax != null) v.push(sql`v.price <= ${Math.round(f.priceMax * 100)}`);
  if (f.inStock) v.push(sql`v.stock > 0`);
  if (f.onSale) v.push(sql`v.compare_at is not null`);
  for (const w of fold(f.q ?? "").split(" ").filter(Boolean).slice(0, 8))
    c.push(w.length >= 4 ? sql`(p.search_text like ${`%${likeEscape(w)}%`} or word_similarity(${w}, p.search_text) > 0.6)` : sql`p.search_text like ${`%${likeEscape(w)}%`}`);
  if (f.brands?.length) c.push(sql`b.slug = any(${arr(f.brands)})`);
  if (f.gender?.length) c.push(sql`p.gender::text = any(${arr(f.gender)})`);
  if (f.family?.length) c.push(sql`p.family::text = any(${arr(f.family)})`);
  if (f.concentration?.length) c.push(sql`p.concentration::text = any(${arr(f.concentration)})`);
  if (f.accords?.length) c.push(sql`p.accords && ${arr(f.accords)}`);
  if (f.notAccords?.length) c.push(sql`not (p.accords && ${arr(f.notAccords)})`);
  if (f.season?.length) c.push(sql`p.seasons && ${arr(f.season)}`);
  if (f.daypart?.length) c.push(sql`p.dayparts && ${arr(f.daypart)}`);
  if (f.occasion?.length) c.push(sql`p.occasions && ${arr(f.occasion)}`);
  if (f.longevityMin) c.push(sql`p.longevity >= ${f.longevityMin}`);
  if (f.ratingMin) c.push(sql`p.rating_count > 0 and p.rating_sum::float / p.rating_count >= ${f.ratingMin}`);
  if (f.featured) c.push(sql`p.featured`);
  if (f.ids) c.push(f.ids.length ? sql`p.id = any(array[${sql.join(f.ids.map((x) => sql`${x}`), sql`, `)}]::uuid[])` : sql`false`);
  if (f.slugs) c.push(f.slugs.length ? sql`p.slug = any(${arr(f.slugs)})` : sql`false`);
  if (f.notId) c.push(sql`p.id <> ${f.notId}`);
  if (f.collection) c.push(sql`exists (select 1 from collection_products cp join collections c on c.id = cp.collection_id where cp.product_id = p.id and c.slug = ${f.collection} and c.active)`);
  // The lateral join picks the size that satisfies the price filter, so the price on the card is one the customer asked for.
  return sql`from products p join brands b on b.id = p.brand_id
    join lateral (select v.*, (select count(*) from variants x where x.product_id = p.id)::int as sizes from variants v where v.product_id = p.id ${v.length ? sql`and ${sql.join(v, sql` and `)}` : sql``} order by (v.stock > 0) desc, v.price limit 1) v on true
    where ${sql.join(c, sql` and `)}`;
}
export async function searchProducts(f: Filters, o: { sort?: Sort; page?: number; perPage?: number; similarTo?: { family: string; accords: string[]; gender: string } } = {}): Promise<{ items: Card[]; total: number; page: number; pages: number }> {
  const perPage = Math.min(o.perPage ?? 24, 60), page = Math.max(1, Math.min(o.page ?? 1, 500)), w = where(f);
  const order = {
    popular: sql`p.sold_count desc, p.featured desc, p.created_at desc`, newest: sql`p.created_at desc`, price_asc: sql`v.price asc`, price_desc: sql`v.price desc`,
    rating: sql`(case when p.rating_count > 0 then p.rating_sum::float / p.rating_count else 0 end) desc, p.rating_count desc`,
  }[o.sort ?? "popular"];
  const near = o.similarTo ? sql`(case when p.family::text = ${o.similarTo.family} then 2 else 0 end + case when p.gender::text = ${o.similarTo.gender} then 1 else 0 end + cardinality(array(select unnest(p.accords) intersect select unnest(${arr(o.similarTo.accords)})))) desc,` : sql``;
  const [rows, count] = await Promise.all([
    db.execute(sql`select p.id, p.slug, p.name, b.name as brand, b.slug as "brandSlug", p.family, p.gender, p.concentration, p.accords, p.longevity, p.projection, p.seasons, p.dayparts, p.occasions,
      p.top_notes as "topNotes", p.heart_notes as "heartNotes", p.base_notes as "baseNotes",
      (select url from product_images i where i.product_id = p.id order by position limit 1) as image,
      (select json_agg(json_build_object('id', x.id, 'sizeMl', x.size_ml, 'price', x.price, 'stock', x.stock) order by x.size_ml) from variants x where x.product_id = p.id) as options, v.id as "variantId", v.size_ml as "sizeMl", v.price, v.compare_at as "compareAt", v.stock, (v.stock > 0) as "inStock", v.sizes,
      (case when p.rating_count > 0 then round(p.rating_sum::numeric / p.rating_count, 1) else 0 end)::float as rating, p.rating_count as "ratingCount", (p.created_at > now() - interval '45 days') as "isNew"
      ${w} order by (v.stock > 0) desc, ${near} ${order}, p.id limit ${perPage} offset ${(page - 1) * perPage}`),
    db.execute(sql`select count(*)::int as n ${w}`),
  ]);
  const total = (count.rows[0] as { n: number }).n;
  return { items: rows.rows as Card[], total, page, pages: Math.max(1, Math.ceil(total / perPage)) };
}
const cachedSearch = unstable_cache(searchProducts, ["search-options"], { tags: ["catalog"], revalidate: 300 });
/** For pages. Typed text and price limits have endless variations, so those go straight to the database. Needs the Next runtime: scripts and tests use searchProducts. */
export const listProducts: typeof searchProducts = (f, o = {}) => (f.q || f.priceMin != null || f.priceMax != null || f.ids ? searchProducts(f, o) : cachedSearch(f, o));
/** Links to the offers page are shown only while something is discounted. */
export const hasOffers = unstable_cache(async () => (await searchProducts({ onSale: true }, { perPage: 1 })).total > 0, ["has-offers"], { tags: ["catalog"], revalidate: 300 });
export async function suggest(q: string) {
  if (fold(q).length < 2) return { items: [], brands: [] };
  const like = `%${likeEscape(fold(q))}%`;
  const [p, all] = await Promise.all([searchProducts({ q }, { perPage: 6 }), db.select({ slug: schema.brands.slug, name: schema.brands.name, aliases: schema.brands.aliases }).from(schema.brands).where(eq(schema.brands.active, true))]);
  const needle = like.slice(1, -1);
  return { items: p.items, brands: all.filter((b) => fold(`${b.name} ${b.aliases}`).includes(needle)).slice(0, 4).map(({ slug, name }) => ({ slug, name })) };
}
export async function getProduct(slug: string) {
  const [row] = await db.select({ p: schema.products, b: schema.brands }).from(schema.products).innerJoin(schema.brands, eq(schema.brands.id, schema.products.brandId)).where(and(eq(schema.products.slug, slug), eq(schema.products.active, true), eq(schema.brands.active, true)));
  if (!row) return null;
  const keys = [...row.p.topNotes, ...row.p.heartNotes, ...row.p.baseNotes];
  const [variants, images, notes] = await Promise.all([
    db.select().from(schema.variants).where(eq(schema.variants.productId, row.p.id)).orderBy(schema.variants.sizeMl),
    db.select().from(schema.productImages).where(eq(schema.productImages.productId, row.p.id)).orderBy(schema.productImages.position),
    keys.length ? db.select().from(schema.notes).where(inArray(schema.notes.slug, keys)) : [],
  ]);
  return { ...row.p, brand: row.b, variants, images, notes: Object.fromEntries(notes.map((n) => [n.slug, n])) };
}
/** For pages. Dates come back from the cache as strings. */
export const cachedProduct = unstable_cache(getProduct, ["product"], { tags: ["catalog"], revalidate: 300 });
/** Rebuild after any change to a product, its brand or its notes. */
export async function buildSearchText(tx: Tx, productId: string) {
  const [r] = await tx.select({ p: schema.products, b: schema.brands }).from(schema.products).innerJoin(schema.brands, eq(schema.brands.id, schema.products.brandId)).where(eq(schema.products.id, productId));
  if (!r) return;
  const keys = [...r.p.topNotes, ...r.p.heartNotes, ...r.p.baseNotes];
  const notes = keys.length ? await tx.select().from(schema.notes).where(inArray(schema.notes.slug, keys)) : [];
  const text = fold([r.b.name, r.b.aliases, r.p.name, r.p.aliases, r.p.family, ...notes.flatMap((n) => Object.values(n.name))].join(" "));
  await tx.update(schema.products).set({ searchText: text }).where(eq(schema.products.id, productId));
}
/** Reads filters from a catalogue URL. Unknown values are dropped rather than failing the page. */
export function filtersFromParams(sp: Record<string, string | string[] | undefined>): { filters: Filters; sort: Sort; page: number } {
  const get = (k: string) => { const v = sp[k]; return (Array.isArray(v) ? v.join(",") : v)?.slice(0, 600); };
  const list = <T extends string>(k: string, allowed: readonly T[]) => { const v = get(k)?.split(",").filter((x): x is T => (allowed as readonly string[]).includes(x)); return v?.length ? v : undefined; };
  const num = (k: string, lo: number, hi: number) => { const v = get(k); const n = v ? Number(v) : NaN; return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : undefined; };
  const sort = get("sort");
  return {
    filters: {
      q: get("q")?.slice(0, 80) || undefined, brands: get("brand")?.split(",").map((s) => s.slice(0, 80)).filter(Boolean).slice(0, 40), gender: list("gender", GENDERS), family: list("family", FAMILIES), accords: list("accord", ACCORDS),
      season: list("season", SEASONS), daypart: list("time", DAYPARTS), occasion: list("occasion", OCCASIONS), concentration: list("type", CONCENTRATIONS), priceMin: num("min", 0, 100000), priceMax: num("max", 0, 100000),
      longevityMin: num("lasting", 1, 5) && Math.round(num("lasting", 1, 5)!), ratingMin: num("rating", 1, 5), inStock: get("stock") === "1" || undefined, onSale: get("sale") === "1" || undefined,
    },
    sort: (SORTS as readonly string[]).includes(sort ?? "") ? (sort as Sort) : "popular", page: Math.round(num("page", 1, 500) ?? 1),
  };
}
