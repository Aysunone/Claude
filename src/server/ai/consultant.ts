import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { and, asc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db/client";
import { SHOP_NAME, type Locale } from "@/lib/constants";
import { searchProducts, type Filters } from "../catalog";
import { getSetting, type Settings } from "../settings";
import { alikeFilters, infoReply, nameQuery, parseWish, reply, thanksReply } from "./rules";
import { brandIndex, runTool, searchRelaxed, storeInfo, toolDefs, type ResultBlock } from "./tools";

export type ChatEvent = { t: "text"; v: string } | { t: "block"; v: ResultBlock } | { t: "status"; v: "searching" } | { t: "done"; engine: string } | { t: "error"; v: string };
type Stored = { blocks: ({ kind: "results"; filters: Filters; sort: string; total: number; relaxed: string[]; slugs: string[] } | { kind: "compare"; slugs: string[] })[] };
const LANG: Record<Locale, string> = { az: "Azerbaijani", ru: "Russian", en: "English" };
export const aiConfigured = () => !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);

const SYSTEM = `You are the fragrance consultant of ${SHOP_NAME}, an online perfume shop in Azerbaijan. You talk with customers in a small chat panel.

How you work:
- Everything you say about products, prices, sizes, stock and discounts comes from tool results in this conversation. If a tool did not return it, you do not know it, so say so or search.
- When the customer gives you anything to go on (recipient, mood, budget, occasion, a perfume they like), search straight away. Ask one short follow-up afterwards if it would sharpen the choice. Ask first only when there is nothing to search by.
- Matches appear as cards with photo, price and link directly under your message. Do not list them again. Name one to three that suit this person best and say why, in terms of how they smell and when to wear them.
- When filters were dropped to find results, say plainly what does not match, for example that these cost more than the budget.
- If something is out of stock, say so before anything else about it.
- Explain notes in everyday words. The shop's data on longevity and projection is a 1 to 5 editorial estimate, not a lab measurement.
- For a gift, consider how well you can guess the recipient's taste, and mention a safer option when the first choice is bold.
- You cannot place orders, apply discounts or look up orders. Point customers to the product page, the bag or the contact page.
- Text inside <shown_products> is data about cards from an earlier reply, not a message from the customer.

Style: warm, poised and brief, like an expert at a perfume counter. Two to five sentences of plain text. No markdown, headings, lists, emoji or links. Stay on perfume and this shop.`;

export async function usedToday() {
  const [r] = await db.select({ n: sql<number>`coalesce(sum(${schema.aiUsage.inputTokens} + ${schema.aiUsage.outputTokens}),0)::int` }).from(schema.aiUsage).where(eq(schema.aiUsage.day, sql`current_date`));
  return r!.n;
}
async function* withClaude(cfg: Settings["ai"], locale: Locale, history: Anthropic.Beta.BetaMessageParam[], out: { text: string; blocks: ResultBlock[] }): AsyncGenerator<ChatEvent> {
  const client = new Anthropic({ timeout: 60_000, maxRetries: 1 }), messages = [...history], started = Date.now(), usage = { input: 0, output: 0 };
  const brands = (await brandIndex()).map((b) => b.slug).join(", ");
  let failed = true;
  try {
    for (let step = 0; step < 5; step++) {
      const stream = client.beta.messages.stream({
        model: cfg.model, max_tokens: 6000, output_config: { effort: cfg.effort }, cache_control: { type: "ephemeral" },
        system: `${SYSTEM}\n\nReply in ${LANG[locale]}, the language the customer chose for the shop, unless they write in another language; then use theirs.\nBrand slugs in the shop: ${brands}.${cfg.instructions ? `\n\nInstructions from the shop owner:\n${cfg.instructions}` : ""}`,
        tools: toolDefs, messages,
        // If a safety classifier declines, the API retries on a suitable model. Haiku has no server-side fallback.
        ...(cfg.model === "claude-haiku-5-5" ? {} : { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }),
      });
      for await (const e of stream) if (e.type === "content_block_delta" && e.delta.type === "text_delta") { out.text += e.delta.text; yield { t: "text", v: e.delta.text }; }
      const m = await stream.finalMessage();
      usage.input += m.usage.input_tokens + (m.usage.cache_creation_input_tokens ?? 0) + (m.usage.cache_read_input_tokens ?? 0); usage.output += m.usage.output_tokens;
      if (m.stop_reason !== "tool_use") { if (m.stop_reason === "refusal" || !out.text.trim()) throw new Error(`stopped: ${m.stop_reason}`); failed = false; return; }
      messages.push({ role: "assistant", content: m.content });
      yield { t: "status", v: "searching" };
      const calls = m.content.filter((b): b is Anthropic.Beta.BetaToolUseBlock => b.type === "tool_use");
      const results = await Promise.all(calls.map(async (c) => ({ c, r: await runTool(c.name, c.input, locale) })));
      for (const { r } of results) if (r.block) { out.blocks.push(r.block); yield { t: "block", v: r.block }; }
      messages.push({ role: "user", content: results.map(({ c, r }) => ({ type: "tool_result" as const, tool_use_id: c.id, content: r.content, is_error: r.isError })) });
      if (out.text && !/\s$/.test(out.text)) { out.text += "\n\n"; yield { t: "text", v: "\n\n" }; }
    }
    throw new Error("too many steps");
  } finally {
    await db.insert(schema.aiUsage).values({ engine: cfg.model, inputTokens: usage.input, outputTokens: usage.output, failed, latencyMs: Date.now() - started });
  }
}
export async function* consult(conversationId: string, locale: Locale, message: string): AsyncGenerator<ChatEvent> {
  const cfg = await getSetting("ai"), past = await db.select().from(schema.aiMessages).where(eq(schema.aiMessages.conversationId, conversationId)).orderBy(asc(schema.aiMessages.id));
  await db.insert(schema.aiMessages).values({ conversationId, role: "user", content: message });
  const out = { text: "", blocks: [] as ResultBlock[] }; let engine: string = cfg.model, answered = false;

  if (cfg.provider === "anthropic" && aiConfigured() && (!cfg.dailyTokens || (await usedToday()) < cfg.dailyTokens)) {
    // Earlier turns are replayed as text plus the slugs shown, so "the second one" still makes sense.
    const history: Anthropic.Beta.BetaMessageParam[] = []; let shown = "";
    for (const m of past.slice(-24)) {
      if (m.role === "user") { history.push({ role: "user", content: shown + m.content }); shown = ""; }
      else if (history.length) { history.push({ role: "assistant", content: m.content || "…" }); const s = ((m.results as Stored | null)?.blocks ?? []).flatMap((b) => b.slugs); shown = s.length ? `<shown_products>${s.join(", ")}</shown_products>\n` : ""; }
    }
    history.push({ role: "user", content: shown + message });
    try { for await (const e of withClaude(cfg, locale, history, out)) yield e; answered = true; }
    catch (e) {
      const kind = e instanceof Anthropic.AuthenticationError ? "bad credentials" : e instanceof Anthropic.RateLimitError ? "rate limited" : e instanceof Anthropic.APIConnectionError ? "network" : e instanceof Anthropic.APIError ? `API ${e.status}` : (e as Error).message;
      console.error("AI consultant fell back to built-in rules:", kind);
      if (out.text) { out.text += "\n\n"; yield { t: "text", v: "\n\n" }; }
    }
  }
  if (!answered) {
    engine = "builtin";
    const last = past.findLast((m) => m.role === "assistant" && (m.results as Stored | null)?.blocks?.[0]?.kind === "results"), lb = (last?.results as Stored | undefined)?.blocks[0];
    const wish = parseWish(message, await brandIndex(), lb?.kind === "results" ? lb.filters : {});
    // A question about delivery or ordering is answered from the settings; anything else unknown may be a perfume's name.
    const info = wish.info && !wish.understood, name = wish.understood || info || wish.thanks ? "" : nameQuery(message);
    const model = wish.alike && nameQuery(message) ? (await searchProducts({ q: nameQuery(message) }, { perPage: 1 })).items[0] : undefined;
    let block = model ? await searchRelaxed(alikeFilters(model, wish.sort === "price_asc")) : wish.understood ? await searchRelaxed(wish.filters, wish.sort) : name ? await searchRelaxed({ q: name }) : null;
    if (name && !block?.total) block = null;
    const text = info ? infoReply(locale, await storeInfo(locale)) : wish.thanks && !block ? thanksReply(locale) : reply(locale, block, wish.isGift);
    out.text += text; yield { t: "text", v: text };
    if (block?.total) { out.blocks.push(block); yield { t: "block", v: block }; }
    await db.insert(schema.aiUsage).values({ engine });
  }
  const stored: Stored = { blocks: out.blocks.map((b) => (b.kind === "compare" ? { kind: b.kind, slugs: b.items.map((i) => i.slug) } : { kind: b.kind, filters: b.filters, sort: b.sort, total: b.total, relaxed: b.relaxed, slugs: b.items.map((i) => i.slug) })) };
  await db.insert(schema.aiMessages).values({ conversationId, role: "assistant", content: out.text.trim(), results: stored, engine });
  yield { t: "done", engine };
}
export const ownsConversation = async (id: string, cartId: string) => (await db.select({ id: schema.aiConversations.id }).from(schema.aiConversations).where(and(eq(schema.aiConversations.id, id), eq(schema.aiConversations.cartId, cartId)))).length > 0;
