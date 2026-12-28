import { OrderError, applyGatewayResult } from "@/server/orders";
import { gateways } from "@/server/payments";
import { getSetting } from "@/server/settings";
import { z } from "zod";
/** Server-to-server callback. The signature is checked before anything in the body is believed. */
export async function POST(req: Request, { params }: { params: Promise<{ provider: string }> }) {
  const { provider } = await params, g = Object.hasOwn(gateways, provider) ? gateways[provider] : undefined;
  if (!g?.configured()) return new Response("Unknown provider", { status: 404 });
  const form = await req.formData().catch(() => null), r = form && g.verify(form);
  if (!r || !z.uuid().safeParse(r.paymentId).success) { console.warn(`Rejected ${provider} callback: bad signature or payload`); return new Response("Invalid signature", { status: 400 }); }
  try { await applyGatewayResult({ ...r, provider }, await getSetting("loyalty")); return new Response("OK"); }
  catch (e) { if (e instanceof OrderError) { console.error(`${provider} callback refused:`, e.code, r.paymentId); return new Response(e.code, { status: 422 }); } throw e; }
}
