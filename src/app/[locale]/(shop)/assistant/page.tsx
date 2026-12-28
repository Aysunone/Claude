import { desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Assistant, type Msg } from "@/components/assistant";
import { Empty } from "@/components/server-ui";
import { db, schema } from "@/db/client";
import { Link } from "@/i18n/routing";
import { pageMeta } from "@/lib/seo";
import type { ResultBlock } from "@/server/ai/tools";
import { findCartId } from "@/server/cart";
import { searchProducts, type Filters, type Sort } from "@/server/catalog";
import { getSetting } from "@/server/settings";
import { speechConfigured } from "@/server/speech";
export async function generateMetadata(): Promise<Metadata> { const [l, t, h] = await Promise.all([getLocale(), getTranslations("ai"), getTranslations("home")]); return pageMeta(l, "/assistant", { title: t("title"), description: h("aiBody") }); }
type Saved = { blocks: ({ kind: "results"; filters: Filters; sort: Sort; relaxed: string[] } | { kind: "compare"; slugs: string[] })[] } | null;
async function restore(cartId: string | null) {
  const [c] = cartId ? await db.select().from(schema.aiConversations).where(eq(schema.aiConversations.cartId, cartId)).orderBy(desc(schema.aiConversations.createdAt)).limit(1) : [];
  if (!c || Date.now() - c.createdAt.getTime() > 7 * 864e5) return { id: null, msgs: [] };
  const rows = (await db.select().from(schema.aiMessages).where(eq(schema.aiMessages.conversationId, c.id)).orderBy(desc(schema.aiMessages.id)).limit(20)).reverse();
  // Cards are read again from the catalogue, so an old conversation still shows today's price and stock.
  const msgs = await Promise.all(rows.map(async (m): Promise<Msg> => ({ role: m.role as "user", text: m.content, engine: m.engine, blocks: await Promise.all(((m.results as Saved)?.blocks ?? []).map(async (b): Promise<ResultBlock> => { if (b.kind === "compare") return { kind: "compare", items: (await searchProducts({ slugs: b.slugs })).items }; const r = await searchProducts(b.filters, { sort: b.sort, perPage: 6 }); return { ...b, items: r.items, total: r.total }; })) })));
  return { id: c.id, msgs };
}
export default async function Page({ searchParams }: { searchParams: Promise<{ ask?: string }> }) {
  const [t, sp, cfg, cartId] = await Promise.all([getTranslations("ai"), searchParams, getSetting("ai"), findCartId()]);
  if (!cfg.enabled) return <Empty title={t("title")} body={t("off")}><Link href="/perfumes" className="btn">OK</Link></Empty>;
  const r = await restore(cartId);
  return <Assistant history={r.msgs} conversation={r.id} ask={typeof sp.ask === "string" ? sp.ask.slice(0, 1000) : null} serverSpeech={speechConfigured()} />;
}
