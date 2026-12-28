import "server-only";
import { revalidateTag, unstable_cache } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db/client";
import { SHOP_NAME } from "@/lib/constants";

const i18n = z.object({ az: z.string().trim().max(4000), ru: z.string().trim().max(4000), en: z.string().trim().max(4000) });
const link = z.union([z.literal(""), z.url({ protocol: /^https$/ })]);
export const settingSchemas = {
  loyalty: z.object({
    /** 500 = 5%. */
    rateBp: z.number().int().min(0).max(5000), expiryDays: z.number().int().min(0).max(3650),
    maxRedeemPct: z.number().int().min(0).max(100), earnOnDiscounted: z.boolean(),
  }),
  delivery: z.object({ methods: z.array(z.object({ id: z.string().regex(/^[a-z_]{2,20}$/), name: i18n, eta: i18n, fee: z.number().int().min(0), freeFrom: z.number().int().min(0), needsAddress: z.boolean(), active: z.boolean() })).min(1) }),
  payments: z.object({ cod: z.boolean(), epoint: z.boolean() }),
  contact: z.object({ phone: z.string().max(40), whatsapp: z.string().regex(/^\d{0,15}$/), email: z.union([z.literal(""), z.email()]), address: i18n, hours: i18n }),
  social: z.object({ instagram: link, tiktok: link, facebook: link, telegram: link }),
  seo: z.object({ title: i18n, description: i18n }),
  ai: z.object({
    enabled: z.boolean(), provider: z.enum(["anthropic", "builtin"]), model: z.enum(["claude-opus-5-6", "claude-sonnet-5-6", "claude-haiku-5-5"]),
    effort: z.enum(["low", "medium", "high"]), instructions: z.string().max(4000), preferInStock: z.boolean(),
    perVisitorHour: z.number().int().min(1).max(500), dailyTokens: z.number().int().min(0).max(100_000_000),
  }),
};
export type Settings = { [K in keyof typeof settingSchemas]: z.infer<(typeof settingSchemas)[K]> };

export const defaultSettings: Settings = {
  // The bonus programme is switched off: nothing is earned, spent or shown.
  loyalty: { rateBp: 0, expiryDays: 0, maxRedeemPct: 0, earnOnDiscounted: false },
  // Only what the shop owner confirmed is on. The others are examples, off until real terms are entered at /admin/site.
  delivery: { methods: [
    { id: "metro", name: { az: "Metroya çatdırılma", ru: "Доставка к метро", en: "Delivery to a metro station" }, eta: { az: "", ru: "", en: "" }, fee: 0, freeFrom: 0, needsAddress: true, active: true },
    { id: "courier", name: { az: "Bakı üzrə kuryer", ru: "Курьер по Баку", en: "Courier in Baku" }, eta: { az: "1–2 iş günü", ru: "1–2 рабочих дня", en: "1–2 working days" }, fee: 500, freeFrom: 15000, needsAddress: true, active: false },
    { id: "regions", name: { az: "Rayonlara poçt", ru: "Почта в регионы", en: "Post to the regions" }, eta: { az: "2–5 iş günü", ru: "2–5 рабочих дней", en: "2–5 working days" }, fee: 700, freeFrom: 20000, needsAddress: true, active: false },
    { id: "pickup", name: { az: "Mağazadan götürmə", ru: "Самовывоз", en: "Store pickup" }, eta: { az: "Hazır olanda zəng edirik", ru: "Позвоним, когда заказ будет готов", en: "We call when it is ready" }, fee: 0, freeFrom: 0, needsAddress: false, active: false },
  ] },
  payments: { cod: true, epoint: true },
  // Left empty on purpose: the shop owner's real details go here. The site hides what is empty.
  contact: { phone: "", whatsapp: "994553902910", email: "", address: { az: "", ru: "", en: "" }, hours: { az: "", ru: "", en: "" } },
  social: { instagram: "https://www.instagram.com/fransua_patrik/", tiktok: "", facebook: "", telegram: "" },
  seo: {
    title: { az: `${SHOP_NAME} | Ətir evi`, ru: `${SHOP_NAME} | Дом ароматов`, en: `${SHOP_NAME} | House of perfume` },
    description: { az: "Creed, Louis Vuitton, Tom Ford, Lattafa və başqa evlərin ətirləri. Süni intellekt məsləhətçisi ilə özünüzə uyğun qoxunu tapın.", ru: "Ароматы Creed, Louis Vuitton, Tom Ford, Lattafa и других домов. Найдите свой аромат с ИИ-консультантом.", en: "Perfumes from Creed, Louis Vuitton, Tom Ford, Lattafa and other houses. Find yours with an AI fragrance consultant." },
  },
  ai: { enabled: true, provider: "anthropic", model: "claude-opus-5-6", effort: "low", instructions: "", preferInStock: true, perVisitorHour: 30, dailyTokens: 2_000_000 },
};

const load = unstable_cache(async () => {
  const rows = await db.select().from(schema.settings);
  return Object.fromEntries(rows.map((r) => [r.key, r.value])) as Record<string, unknown>;
}, ["settings"], { tags: ["settings"], revalidate: 300 });

/** Stored values are validated on read, so a bad row falls back to defaults instead of breaking the shop. */
export async function getSetting<K extends keyof Settings>(key: K): Promise<Settings[K]> {
  const parsed = settingSchemas[key].safeParse((await load())[key]);
  return (parsed.success ? parsed.data : defaultSettings[key]) as Settings[K];
}
export async function saveSetting<K extends keyof Settings>(key: K, value: Settings[K]) {
  await db.insert(schema.settings).values({ key, value }).onConflictDoUpdate({ target: schema.settings.key, set: { value, updatedAt: new Date() } });
  revalidateTag("settings", { expire: 0 });
}
