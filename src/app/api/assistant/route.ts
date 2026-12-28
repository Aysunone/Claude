import { hasLocale } from "next-intl";
import { z } from "zod";
import { db, schema } from "@/db/client";
import { LOCALES } from "@/lib/constants";
import { consult, ownsConversation, type ChatEvent } from "@/server/ai/consultant";
import { ensureCartId } from "@/server/cart";
import { sameOrigin } from "@/server/origin";
import { clientIp, rateLimit } from "@/server/security";
import { getSetting } from "@/server/settings";
const body = z.object({ message: z.string().trim().min(1).max(1000), conversationId: z.uuid().nullable(), locale: z.string() });
/** Streams newline-delimited JSON events. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return Response.json({ error: "forbidden" }, { status: 403 });
  const p = body.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ error: "invalid" }, { status: 400 });
  const cfg = await getSetting("ai");
  if (!cfg.enabled) return Response.json({ error: "off" }, { status: 503 });
  const cartId = await ensureCartId(), ip = await clientIp();
  // Clearing cookies gives a new visitor id, so the address has its own, wider limit.
  if (!(await rateLimit("ai", cartId, cfg.perVisitorHour, 3600)) || !(await rateLimit("ai-ip", ip, cfg.perVisitorHour * 5, 3600))) return Response.json({ error: "limit" }, { status: 429 });
  const locale = hasLocale(LOCALES, p.data.locale) ? p.data.locale : "az"; let id = p.data.conversationId;
  if (!id || !(await ownsConversation(id, cartId))) id = (await db.insert(schema.aiConversations).values({ cartId, locale }).returning({ id: schema.aiConversations.id }))[0]!.id;
  const enc = new TextEncoder(), line = (e: ChatEvent | { t: "id"; v: string }) => enc.encode(`${JSON.stringify(e)}\n`), conv = id;
  return new Response(new ReadableStream({
    async start(c) {
      const send = (e: Parameters<typeof line>[0]) => { try { c.enqueue(line(e)); } catch { /* The visitor left. The reply is still finished and saved. */ } };
      send({ t: "id", v: conv });
      try { for await (const e of consult(conv, locale, p.data.message)) send(e); } catch (e) { console.error("Assistant failed:", e); send({ t: "error", v: "error" }); }
      try { c.close(); } catch { /* already closed */ }
    },
  }), { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store", "x-accel-buffering": "no" } });
}
