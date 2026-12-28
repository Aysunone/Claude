// Puts the shop's own list (scripts/data/shop-list.ts) into the catalogue without touching anything else.
// A perfume already imported only gets its prices and shop picture updated, so edits made in the admin stay. A demo perfume of the same name becomes the real one.
import { existsSync } from "node:fs";
import { and, eq, inArray, notInArray, sql } from "drizzle-orm";
import { db, schema } from "../src/db/client";
import { buildSearchText } from "../src/server/catalog";
import { BRANDS, COLLECTIONS } from "./data/catalog";
import { NOTES } from "./data/notes";
import { LIST, LIST_BRANDS, LIST_NOTES, TOP8 } from "./data/shop-list";

const name = Object.fromEntries([...NOTES, ...LIST_NOTES].map((x) => [x.slug, x.name]));
const L = {
  dark: ["Tünd və sirli ətir.", "Тёмный, загадочный аромат.", "A dark, mysterious perfume."], fresh: ["Təmiz və sərin ətir.", "Чистый, прохладный аромат.", "A clean, cool perfume."], floral: ["Yumşaq çiçək ətri.", "Мягкий цветочный аромат.", "A soft floral perfume."],
  woody: ["İsti, odunsu ətir.", "Тёплый древесный аромат.", "A warm, woody perfume."], oriental: ["Zəngin Şərq ətri.", "Насыщенный восточный аромат.", "A rich oriental perfume."], gourmand: ["Şirin, iştahaçan ətir.", "Сладкий, гурманский аромат.", "A sweet, edible-smelling perfume."],
} as const;
const describe = (p: (typeof LIST)[number]) => {
  const keys = [...new Set([...p.top, ...p.heart, ...p.base])];
  const join = (l: "az" | "ru" | "en") => { const v = keys.map((k) => name[k]![l]); return v.length > 1 ? `${v.slice(0, -1).join(", ")}${{ az: " və ", ru: " и ", en: " and " }[l]}${v.at(-1)}` : v[0]!; };
  return { az: `${L[p.family][0]} Əsas notlar: ${join("az")}.`, ru: `${L[p.family][1]} Основные ноты: ${join("ru")}.`, en: `${L[p.family][2]} Main notes: ${join("en")}.` };
};
const { products, variants, productImages: images, brands, notes, collections, collectionProducts } = schema;
for (const p of LIST) if (!existsSync(`public/art/scenes/${p.slug}.webp`)) throw new Error(`No picture for ${p.slug}`);

let added = 0, repriced = 0;
await db.transaction(async (tx) => {
  await tx.insert(notes).values([...NOTES, ...LIST_NOTES]).onConflictDoNothing();
  await tx.insert(brands).values([...BRANDS, ...LIST_BRANDS].filter((b) => LIST.some((p) => p.brand === b.slug)).map((b) => ({ ...b, description: { az: `${b.name} ətirləri. Mənşə ölkəsi: ${b.country.az}.`, ru: `Ароматы ${b.name}. Страна: ${b.country.ru}.`, en: `Perfumes by ${b.name}. Country: ${b.country.en}.` } }))).onConflictDoNothing();
  const brandId = Object.fromEntries((await tx.select({ id: brands.id, slug: brands.slug }).from(brands)).map((b) => [b.slug, b.id]));
  const cols = await tx.select({ id: collections.id, slug: collections.slug }).from(collections);
  for (const [i, p] of LIST.entries()) {
    const [old] = await tx.select({ id: products.id, isDemo: products.isDemo }).from(products).where(eq(products.slug, p.slug));
    if (old && !old.isDemo) {
      for (const v of p.variants) await tx.update(variants).set({ price: v.price }).where(and(eq(variants.productId, old.id), eq(variants.sizeMl, v.sizeMl)));
      // Pictures of the first import sat on plain white under another path; one uploaded in the admin is left alone.
      await tx.update(images).set({ url: `/art/scenes/${p.slug}.webp` }).where(and(eq(images.productId, old.id), eq(images.url, `/art/perfumes/${p.slug}.webp`)));
      repriced++; continue;
    }
    const row = { slug: p.slug, brandId: brandId[p.brand]!, name: p.name, aliases: p.aliases, description: describe(p), gender: p.gender, family: p.family, accords: p.accords, concentration: p.concentration, longevity: p.longevity, projection: p.projection, seasons: p.seasons, dayparts: p.dayparts, occasions: p.occasions, topNotes: p.top, heartNotes: p.heart, baseNotes: p.base, isDemo: false, active: true, createdAt: new Date(Date.now() - i * 6e4), updatedAt: new Date() };
    const id = (old ? await tx.update(products).set(row).where(eq(products.id, old.id)).returning({ id: products.id }) : await tx.insert(products).values(row).returning({ id: products.id }))[0]!.id;
    await tx.delete(variants).where(and(eq(variants.productId, id), notInArray(variants.sizeMl, p.variants.map((v) => v.sizeMl))));
    for (const v of p.variants) await tx.insert(variants).values({ ...v, productId: id, sku: `${p.slug}-${v.sizeMl}`.toUpperCase() }).onConflictDoUpdate({ target: [variants.productId, variants.sizeMl], set: { price: v.price, compareAt: null, stock: v.stock } });
    await tx.delete(images).where(eq(images.productId, id));
    await tx.insert(images).values({ productId: id, url: `/art/scenes/${p.slug}.webp`, position: 0 });
    await tx.delete(collectionProducts).where(eq(collectionProducts.productId, id));
    const fits = cols.filter((c) => COLLECTIONS.find((x) => x.slug === c.slug)?.pick(p));
    if (fits.length) await tx.insert(collectionProducts).values(fits.map((c) => ({ collectionId: c.id, productId: id })));
    await buildSearchText(tx, id); added++;
  }
  // The home page row is only set on the first import; later it belongs to the admin.
  if (added === LIST.length) await tx.update(products).set({ featured: sql`${inArray(products.slug, TOP8)}` });
});
console.log(`${added} perfumes added, ${repriced} already there (prices checked). A running site shows them within 5 minutes.`);
process.exit(0);
