import { z } from "zod";
import { sameOrigin } from "@/server/origin";
import { clientIp, rateLimit } from "@/server/security";
import { speechConfigured, synthesize } from "@/server/speech";
export async function POST(req: Request) {
  if (!speechConfigured()) return new Response(null, { status: 501 });
  if (!sameOrigin(req)) return new Response(null, { status: 403 });
  const p = z.object({ text: z.string().min(1).max(1500), locale: z.enum(["az", "ru", "en"]) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return new Response(null, { status: 400 });
  if (!(await rateLimit("tts", await clientIp(), 60, 3600))) return new Response(null, { status: 429 });
  const r = await synthesize(p.data.text, p.data.locale).catch(() => null);
  return r?.ok ? new Response(r.body, { headers: { "content-type": "audio/mpeg", "cache-control": "no-store" } }) : new Response(null, { status: 502 });
}
