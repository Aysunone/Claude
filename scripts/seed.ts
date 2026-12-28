// Loads the DEMO catalogue. Refuses to touch a database that already has products unless --reset is given.
import { sql } from "drizzle-orm";
import { db, schema } from "../src/db/client";
import { buildSearchText } from "../src/server/catalog";
import { BRANDS, COLLECTIONS, PRODUCTS } from "./data/catalog";
import { FAMILY_ART } from "../src/lib/constants";
import { NOTES } from "./data/notes";

const [{ n }] = (await db.execute(sql`select count(*)::int n from products`)).rows as [{ n: number }];
if (n && !process.argv.includes("--reset")) { console.log(`Database already has ${n} products. Use --reset to replace the catalogue.`); process.exit(0); }
const name = Object.fromEntries(NOTES.map((x) => [x.slug, x.name]));
const L = {
  open: { dark: ["Tünd və sirli ətir.", "Тёмный, загадочный аромат.", "A dark, mysterious perfume."], fresh: ["Təmiz və sərin ətir.", "Чистый, прохладный аромат.", "A clean, cool perfume."], floral: ["Yumşaq çiçək ətri.", "Мягкий цветочный аромат.", "A soft floral perfume."], woody: ["İsti, odunsu ətir.", "Тёплый древесный аромат.", "A warm, woody perfume."], oriental: ["Zəngin Şərq ətri.", "Насыщенный восточный аромат.", "A rich oriental perfume."], gourmand: ["Şirin, iştahaçan ətir.", "Сладкий, гурманский аромат.", "A sweet, edible-smelling perfume."] },
} as const;
const join = (keys: string[], l: "az" | "ru" | "en") => { const v = keys.map((k) => name[k]![l]); const and = { az: " və ", ru: " и ", en: " and " }[l]; return v.length > 1 ? v.slice(0, -1).join(", ") + and + v.at(-1) : v[0]!; };
const describe = (p: (typeof PRODUCTS)[number]) => ({
  az: `${L.open[p.family][0]} Açılış notları: ${join(p.top, "az")}. Sonra ${join(p.heart, "az")}, sonda isə ${join(p.base, "az")} hiss olunur.`,
  ru: `${L.open[p.family][1]} Верхние ноты: ${join(p.top, "ru")}. В сердце: ${join(p.heart, "ru")}. В базе: ${join(p.base, "ru")}.`,
  en: `${L.open[p.family][2]} It opens with ${join(p.top, "en")}, moves to ${join(p.heart, "en")}, and settles on ${join(p.base, "en")}.`,
});
const FEATURED = new Set(["creed-aventus", "tom-ford-black-orchid", "lattafa-khamrah", "dior-jadore", "maison-francis-kurkdjian-baccarat-rouge-540", "armani-acqua-di-gio", "yves-saint-laurent-libre", "parfums-de-marly-delina"]);
await db.transaction(async (tx) => {
  await tx.execute(sql`truncate brands, products, notes, collections, banners restart identity cascade`);
  await tx.insert(schema.notes).values(NOTES);
  const brands = await tx.insert(schema.brands).values(BRANDS.map((b) => ({ ...b, description: { az: `${b.name} ətirləri. Mənşə ölkəsi: ${b.country.az}.`, ru: `Ароматы ${b.name}. Страна: ${b.country.ru}.`, en: `Perfumes by ${b.name}. Country: ${b.country.en}.` } }))).returning();
  const ids: Record<string, string> = {};
  for (const p of PRODUCTS) {
    const [row] = await tx.insert(schema.products).values({
      slug: p.slug, brandId: brands.find((b) => b.slug === p.brand)!.id, name: p.name, aliases: p.aliases, description: describe(p), gender: p.gender, family: p.family, accords: p.accords, concentration: p.concentration, longevity: p.longevity, projection: p.projection,
      seasons: p.seasons, dayparts: p.dayparts, occasions: p.occasions, topNotes: p.top, heartNotes: p.heart, baseNotes: p.base, isDemo: true, featured: FEATURED.has(p.slug),
      createdAt: new Date(Date.now() - ((p.i * 37) % PRODUCTS.length) * 5 * 864e5),
    }).returning();
    ids[p.slug] = row!.id;
    await tx.insert(schema.variants).values(p.variants.map((v) => ({ ...v, productId: row!.id, sku: `${p.slug}-${v.sizeMl}`.toUpperCase() })));
    await tx.insert(schema.productImages).values([{ productId: row!.id, url: FAMILY_ART[p.family], position: 0 }, { productId: row!.id, url: p.family === "gourmand" ? "/art/bottle-amber-elixir.jpg" : "/art/editorial-atelier.jpg", position: 1 }]);
    await buildSearchText(tx, row!.id);
  }
  for (const [i, c] of COLLECTIONS.entries()) {
    const [row] = await tx.insert(schema.collections).values({ slug: c.slug, title: c.title, description: c.description, imageUrl: `/art/${c.art}.jpg`, position: i }).returning();
    await tx.insert(schema.collectionProducts).values(PRODUCTS.filter(c.pick).map((p) => ({ collectionId: row!.id, productId: ids[p.slug]! })));
  }
  await tx.insert(schema.banners).values({ placement: "promo", title: { az: "Seçilmiş ətirlərdə endirim", ru: "Скидки на избранные ароматы", en: "Savings on selected perfumes" }, body: { az: "Endirimli ölçülər qiymətin yanında əvvəlki qiymətlə göstərilir.", ru: "У размеров со скидкой указана и прежняя цена.", en: "Discounted sizes show the previous price next to the new one." }, cta: { az: "Təkliflərə bax", ru: "Смотреть предложения", en: "See the offers" }, href: "/offers", imageUrl: "/art/col-discovery-gifts.jpg" });
});
console.log(`Seeded ${PRODUCTS.length} demo perfumes from ${BRANDS.length} brands.`);
process.exit(0);
