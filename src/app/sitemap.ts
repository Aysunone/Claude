import { eq } from "drizzle-orm";
import type { MetadataRoute } from "next";
import { db, schema } from "@/db/client";
import { LOCALES } from "@/lib/constants";
import { localePath } from "@/lib/seo";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [p, b, c] = await Promise.all([db.select({ s: schema.products.slug, u: schema.products.updatedAt }).from(schema.products).where(eq(schema.products.active, true)), db.select({ s: schema.brands.slug }).from(schema.brands).where(eq(schema.brands.active, true)), db.select({ s: schema.collections.slug }).from(schema.collections).where(eq(schema.collections.active, true))]);
  const base = process.env.SITE_URL, all: [string, Date?][] = [...["/", "/perfumes", "/men", "/women", "/unisex", "/new", "/best-sellers", "/offers", "/brands", "/collections", "/assistant", "/contact", "/faq", "/delivery", "/returns", "/terms", "/privacy"].map((x): [string] => [x]), ...p.map((x): [string, Date] => [`/perfumes/${x.s}`, x.u]), ...b.map((x): [string] => [`/brands/${x.s}`]), ...c.map((x): [string] => [`/collections/${x.s}`])];
  return all.flatMap(([path, lastModified]) => LOCALES.map((l) => ({ url: base + localePath(l, path), lastModified, alternates: { languages: Object.fromEntries(LOCALES.map((x) => [x, base + localePath(x, path)])) } })));
}
