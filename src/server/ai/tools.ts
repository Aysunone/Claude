import type Anthropic from "@anthropic-ai/sdk";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db/client";
import { ACCORDS, CONCENTRATIONS, DAYPARTS, FAMILIES, GENDERS, OCCASIONS, SEASONS, type Locale } from "@/lib/constants";
import { formatMoney } from "@/lib/money";
import { searchProducts, type Card, type Filters, type Sort } from "../catalog";
import { getSetting } from "../settings";

export type ResultBlock = { kind: "results"; filters: Filters; sort: Sort; total: number; items: Card[]; relaxed: string[] } | { kind: "compare"; items: Card[] };

const list = (v: readonly string[], description: string) => ({ type: "array", items: { type: "string", enum: [...v] }, description });
export const toolDefs: Anthropic.Beta.BetaTool[] = [
  {
    name: "search_perfumes", eager_input_streaming: true,
    description: "Search the shop's live catalogue. The customer automatically sees every match as product cards with photo, price and link, so call this once per request with the best filters you can infer. Omit filters the customer did not imply. If nothing matches, the tool itself relaxes filters and reports which ones.",
    input_schema: { type: "object", additionalProperties: false, properties: {
      query: { type: "string", description: "Only for a perfume name, brand or a specific note. Leave out for general wishes." },
      brands: { type: "array", items: { type: "string" }, description: "Brand slugs such as tom-ford" },
      gender: list(GENDERS, "For a woman pass women and unisex; for a man pass men and unisex."),
      family: list(FAMILIES, "Mood of the perfume. Heavy, intense or mysterious: dark, oriental, gourmand."),
      accords: list(ACCORDS, "Character"), not_accords: list(ACCORDS, "Characters the customer does not want, such as sweet for 'not sweet'."), season: list(SEASONS, "Season"), daypart: list(DAYPARTS, "Day or night"), occasion: list(OCCASIONS, "Occasion"), concentration: list(CONCENTRATIONS, "Strength"),
      price_min_azn: { type: "number" }, price_max_azn: { type: "number" }, longevity_min: { type: "integer", minimum: 1, maximum: 5, description: "5 lasts longest. Use 4 when the customer wants strong or heavy." },
      on_sale: { type: "boolean" }, include_out_of_stock: { type: "boolean", description: "Only when the customer asks about a specific product that may be sold out." },
      sort: { type: "string", enum: ["popular", "newest", "price_asc", "price_desc", "rating"] },
    } },
  },
  { name: "compare_perfumes", eager_input_streaming: true, description: "Show two to four perfumes side by side. Use slugs returned by search_perfumes.", input_schema: { type: "object", additionalProperties: false, required: ["slugs"], properties: { slugs: { type: "array", items: { type: "string" }, minItems: 2, maxItems: 4 } } } },
  { name: "get_store_info", description: "Delivery methods and fees, how to order, and contact details.", input_schema: { type: "object", additionalProperties: false, properties: {} } },
];
const searchInput = z.object({
  query: z.string().max(80).optional(), brands: z.array(z.string()).max(10).optional(), gender: z.array(z.enum(GENDERS)).optional(), family: z.array(z.enum(FAMILIES)).optional(), accords: z.array(z.enum(ACCORDS)).optional(), not_accords: z.array(z.enum(ACCORDS)).optional(), season: z.array(z.enum(SEASONS)).optional(),
  daypart: z.array(z.enum(DAYPARTS)).optional(), occasion: z.array(z.enum(OCCASIONS)).optional(), concentration: z.array(z.enum(CONCENTRATIONS)).optional(), price_min_azn: z.number().min(0).optional(), price_max_azn: z.number().min(0).optional(),
  longevity_min: z.number().int().min(1).max(5).optional(), on_sale: z.boolean().optional(), include_out_of_stock: z.boolean().optional(), sort: z.enum(["popular", "newest", "price_asc", "price_desc", "rating"]).optional(),
});
/** Drops the softest wishes first. Budget and gender go last, and the caller is always told what was dropped. */
const RELAX: (keyof Filters)[] = ["season", "daypart", "occasion", "longevityMin", "concentration", "accords", "family", "notAccords", "priceMin", "brands", "priceMax"];
export async function searchRelaxed(filters: Filters, sort: Sort = "popular"): Promise<ResultBlock & { kind: "results" }> {
  let f = { ...filters }; const relaxed: string[] = [];
  for (const k of [null, ...RELAX]) {
    if (k) { if (f[k] === undefined) continue; f = { ...f, [k]: undefined }; relaxed.push(k); }
    const r = await searchProducts(f, { sort: relaxed.includes("priceMax") ? "price_asc" : sort, perPage: 6 });
    if (r.total) return { kind: "results", filters: f, sort: relaxed.includes("priceMax") ? "price_asc" : sort, total: r.total, items: r.items, relaxed };
  }
  return { kind: "results", filters, sort, total: 0, items: [], relaxed: [] };
}
const brief = (c: Card) => ({ slug: c.slug, brand: c.brand, name: c.name, gender: c.gender, family: c.family, accords: c.accords, concentration: c.concentration, size_ml: c.sizeMl, price_azn: c.price / 100, sizes: c.options.map((o) => ({ ml: o.sizeMl, price_azn: o.price / 100 })), was_azn: c.compareAt ? c.compareAt / 100 : undefined, in_stock: c.inStock, units_left: c.stock, longevity: c.longevity, projection: c.projection, seasons: c.seasons, time: c.dayparts, occasions: c.occasions, top: c.topNotes, heart: c.heartNotes, base: c.baseNotes, rating: c.ratingCount ? c.rating : null });

export async function runTool(name: string, input: unknown, locale: Locale): Promise<{ content: string; isError?: boolean; block?: ResultBlock }> {
  if (name === "search_perfumes") {
    const p = searchInput.safeParse(input);
    if (!p.success) return { content: `Invalid input: ${z.prettifyError(p.error)}`, isError: true };
    const i = p.data, { preferInStock } = await getSetting("ai");
    const block = await searchRelaxed({ q: i.query, brands: i.brands?.length ? i.brands : undefined, gender: i.gender, family: i.family, accords: i.accords, notAccords: i.not_accords, season: i.season, daypart: i.daypart, occasion: i.occasion, concentration: i.concentration, priceMin: i.price_min_azn, priceMax: i.price_max_azn, longevityMin: i.longevity_min, onSale: i.on_sale, inStock: i.include_out_of_stock || !preferInStock ? undefined : true }, i.sort);
    return { content: JSON.stringify({ total_matches: block.total, filters_dropped_to_find_these: block.relaxed, shown_first: block.items.map(brief), note: block.total > 6 ? "The customer can load the rest under your message." : undefined }), block };
  }
  if (name === "compare_perfumes") {
    const p = z.object({ slugs: z.array(z.string().max(120)).min(2).max(4) }).safeParse(input);
    if (!p.success) return { content: "Pass two to four slugs.", isError: true };
    const { items } = await searchProducts({ slugs: p.data.slugs });
    if (items.length < 2) return { content: "Fewer than two of those slugs exist. Search first.", isError: true };
    return { content: JSON.stringify(items.map(brief)), block: { kind: "compare", items } };
  }
  if (name === "get_store_info") return { content: JSON.stringify(await storeInfo(locale)) };
  return { content: "Unknown tool", isError: true };
}
export async function storeInfo(l: Locale) {
  const [d, c] = await Promise.all([getSetting("delivery"), getSetting("contact")]);
  return {
    delivery: d.methods.filter((m) => m.active).map((m) => ({ name: m.name[l], eta: m.eta[l], fee: m.fee ? formatMoney(m.fee, l) : { az: "pulsuz", ru: "бесплатно", en: "free" }[l], free_from: m.freeFrom ? formatMoney(m.freeFrom, l) : null })),
    ordering: "Press the 'Sifariş et' (Order) button on a perfume, choose the size, and WhatsApp opens with the message ready. For several perfumes, add them to the bag and order from there. The order, delivery and payment are agreed in that chat. There is no online checkout and no bonus programme.",
    contact: { phone: c.phone || null, email: c.email || null, whatsapp: c.whatsapp ? `+${c.whatsapp}` : null },
  };
}
export async function brandIndex() { return db.select({ slug: schema.brands.slug, name: schema.brands.name, aliases: schema.brands.aliases }).from(schema.brands).where(eq(schema.brands.active, true)).orderBy(schema.brands.slug); }
