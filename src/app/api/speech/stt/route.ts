import { hasLocale } from "next-intl";
import { LOCALES } from "@/lib/constants";
import { sameOrigin } from "@/server/origin";
import { clientIp, rateLimit } from "@/server/security";
import { speechConfigured, transcribe } from "@/server/speech";
const MAX = 2_000_000; // about 60 seconds of 16 kHz mono audio
export async function POST(req: Request) {
  if (!speechConfigured()) return new Response(null, { status: 501 });
  if (!sameOrigin(req)) return new Response(null, { status: 403 });
  if (Number(req.headers.get("content-length") ?? MAX + 1) > MAX) return new Response(null, { status: 413 });
  if (!(await rateLimit("stt", await clientIp(), 60, 3600))) return new Response(null, { status: 429 });
  const l = new URL(req.url).searchParams.get("locale"), wav = await req.arrayBuffer();
  if (!hasLocale(LOCALES, l) || wav.byteLength > MAX) return new Response(null, { status: 400 });
  try { return Response.json({ text: await transcribe(wav, l) }); } catch { return new Response(null, { status: 502 }); }
}
